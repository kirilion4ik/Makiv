import schema from './schema.sql'

const DAYS = 14
const SLOTS = [9, 12, 15, 18] // each window lasts three hours
const SLOT_SIZE = 8
const LEAD_HOURS = 2
const FEE = 150
const STATUSES = ['new', 'making', 'done', 'cancelled']

class HttpError extends Error {
  constructor(status, code, fields) {
    super(code)
    this.status = status
    this.body = { error: code, ...(fields && { fields }) }
  }
}
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } })

// Kyiv date and hour
export function kyivNow(at = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(at).map((x) => [x.type, x.value]))
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) + Number(p.minute) / 60 }
}
const addDays = (date, n) => new Date(Date.parse(`${date}T00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const inTime = (now, date, slot) => date > now.date || (date === now.date && slot >= now.hour + LEAD_HOURS)

// ---------- input

async function body(request) {
  // A cross-site form cannot send this type, so it doubles as the CSRF check.
  if (!request.headers.get('content-type')?.startsWith('application/json')) throw new HttpError(415, 'json_only')
  try {
    const data = await request.json()
    if (data && typeof data === 'object') return data
  } catch {}
  throw new HttpError(400, 'bad_request')
}
const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

async function limit(db, key, max, seconds) {
  const now = Math.floor(Date.now() / 1000)
  const [, count] = await db.batch([
    db.prepare('DELETE FROM attempts WHERE at < ?').bind(now - 3600),
    db.prepare('SELECT count(*) AS n FROM attempts WHERE key = ? AND at > ?').bind(key, now - seconds)
  ])
  if (count.results[0].n >= max) throw new HttpError(429, 'too_many')
  await db.prepare('INSERT INTO attempts (key, at) VALUES (?, ?)').bind(key, now).run()
}
const ip = (request) => request.headers.get('cf-connecting-ip') || 'local'

// ---------- admin session: a signed expiry, so there is nothing to store

const enc = new TextEncoder()
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
async function sign(value, secret) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(value)))
}
function same(a, b) {
  if (a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}
async function requireAdmin(request, env) {
  if (!env.ADMIN_PASSWORD) throw new HttpError(503, 'admin_not_configured')
  const [exp, mac] = (request.headers.get('cookie')?.match(/(?:^|;\s*)makiv_admin=([^;]+)/)?.[1] || '').split('.')
  if (!mac || !(Number(exp) > Date.now()) || !same(mac, await sign(exp, env.ADMIN_PASSWORD))) throw new HttpError(401, 'unauthorized')
}
const cookie = (request, value, age) =>
  `makiv_admin=${value}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${age}${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`

// ---------- orders

async function windows(db) {
  const now = kyivNow()
  const load = (await db.prepare('SELECT * FROM slot_load WHERE date >= ?').bind(now.date).all()).results
  return Array.from({ length: DAYS }, (_, i) => addDays(now.date, i)).map((date) => ({
    date, slots: SLOTS.filter((s) => inTime(now, date, s) && (load.find((l) => l.date === date && l.slot === s)?.n || 0) < SLOT_SIZE)
  }))
}

// The same bouquet sent twice becomes one line. null: the list is not usable.
export function readItems(raw) {
  if (!Array.isArray(raw) || !raw.length || raw.length > 20) return null
  const lines = new Map()
  for (const x of raw) {
    const [id, qty, size] = [Number(x?.id), Number(x?.qty), x?.size]
    if (!Number.isInteger(id) || !Number.isInteger(qty) || qty < 1 || !['normal', 'large'].includes(size)) return null
    const key = `${id} ${size}`
    lines.set(key, { id, size, qty: (lines.get(key)?.qty || 0) + qty })
  }
  return [...lines.values()].every((l) => l.qty <= 20) ? [...lines.values()] : null
}

async function createOrder(request, env) {
  const db = env.DB
  const b = await body(request)
  const delivery = b.way === 'delivery'
  const fields = {}
  const [name, recipient, address, note] = [text(b.name, 80), text(b.recipient, 80), text(b.address, 200), text(b.note, 300)]
  const phone = text(b.phone, 32).replace(/[\s()-]/g, '')
  if (!delivery && b.way !== 'pickup') fields.way = 'required'
  if (name.length < 2) fields.name = 'required'
  if (!/^\+?\d{9,15}$/.test(phone)) fields.phone = 'phone'
  if (delivery && address.length < 5) fields.address = 'required'
  if (!b.agree) fields.agree = 'required'
  const slot = Number(b.slot)
  const now = kyivNow()
  if (typeof b.date !== 'string' || !SLOTS.includes(slot)) fields.slot = 'slot'
  if (Object.keys(fields).length) throw new HttpError(422, 'invalid', fields)
  if (!/^\d{4}-\d\d-\d\d$/.test(b.date) || !inTime(now, b.date, slot) || b.date > addDays(now.date, DAYS - 1)) throw new HttpError(409, 'slot_gone')
  const items = readItems(b.items)
  if (!items) throw new HttpError(422, 'bad_cart')
  await limit(db, `order:${ip(request)}`, 10, 3600)

  const rows = (await db.prepare('SELECT id, price, price_large FROM products WHERE is_active').all()).results
  const lines = items.map((i) => ({ ...i, product: rows.find((r) => r.id === i.id) }))
  if (lines.some((l) => !l.product)) throw new HttpError(409, 'out_of_stock')
  for (const l of lines) l.price = l.size === 'large' ? l.product.price_large : l.product.price
  const fee = delivery ? FEE : 0
  const total = fee + lines.reduce((sum, l) => sum + l.price * l.qty, 0)
  const token = crypto.randomUUID().replaceAll('-', '')
  // One transaction: without the flowers or the window nothing is written.
  try {
    await db.batch([
      db.prepare('INSERT INTO orders (token, way, date, slot, name, phone, recipient, address, note, fee, total) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(token, b.way, b.date, slot, name, phone, delivery ? recipient : '', delivery ? address : '', note, fee, total),
      db.prepare('INSERT INTO slot_load (date, slot, n) VALUES (?, ?, 1) ON CONFLICT (date, slot) DO UPDATE SET n = n + 1').bind(b.date, slot),
      ...lines.flatMap((l) => [
        db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').bind(l.qty, l.id),
        db.prepare('INSERT INTO order_items (token, product_id, size, qty, price) VALUES (?, ?, ?, ?, ?)').bind(token, l.id, l.size, l.qty, l.price)
      ])
    ])
  } catch (e) {
    if (/stock_left/.test(e.message)) throw new HttpError(409, 'out_of_stock')
    if (/slot_full/.test(e.message)) throw new HttpError(409, 'slot_gone')
    throw e
  }
  return json({ token }, 201)
}

const ITEMS = 'SELECT i.token, i.size, i.qty, i.price, p.slug, p.name_uk, p.name_en FROM order_items i JOIN products p ON p.id = i.product_id'
async function orderByToken(db, token) {
  const [order, items] = await db.batch([db.prepare('SELECT * FROM orders WHERE token = ?').bind(token), db.prepare(`${ITEMS} WHERE i.token = ?`).bind(token)])
  if (!order.results[0]) throw new HttpError(404, 'not_found')
  return { ...order.results[0], items: items.results }
}

// Flowers and the window come back once: every statement looks at the status, which changes last.
const cancel = (db, token) => db.batch([
  db.prepare(`UPDATE products SET stock = stock + (SELECT sum(qty) FROM order_items WHERE token = ?1 AND product_id = products.id)
    WHERE id IN (SELECT product_id FROM order_items WHERE token = ?1) AND (SELECT status FROM orders WHERE token = ?1) <> 'cancelled'`).bind(token),
  db.prepare(`UPDATE slot_load SET n = n - 1 WHERE (date, slot) = (SELECT date, slot FROM orders WHERE token = ?1 AND status <> 'cancelled')`).bind(token),
  db.prepare(`UPDATE orders SET status = 'cancelled' WHERE token = ?1`).bind(token)
])

// ---------- routes

async function route(request, env, method, path) {
  const db = env.DB
  let m
  if (method === 'GET' && path === '/shop') {
    const products = (await db.prepare('SELECT * FROM products WHERE is_active ORDER BY id').all()).results
    return json({ today: kyivNow().date, fee: FEE, days: await windows(db), products: products.map(({ is_active, ...p }) => p) })
  }
  if (method === 'POST' && path === '/orders') return createOrder(request, env)
  if (method === 'GET' && (m = path.match(/^\/orders\/([0-9a-f]{32})$/))) {
    const { id, phone, ...order } = await orderByToken(db, m[1])
    return json({ ...order, can_cancel: order.status === 'new' && inTime(kyivNow(), order.date, order.slot) })
  }
  if (method === 'POST' && (m = path.match(/^\/orders\/([0-9a-f]{32})\/cancel$/))) {
    await body(request)
    const order = await orderByToken(db, m[1])
    if (order.status !== 'new' || !inTime(kyivNow(), order.date, order.slot)) throw new HttpError(409, 'too_late')
    await cancel(db, m[1])
    return json({ ok: true })
  }

  if (path === '/admin/login' && method === 'POST') {
    if (!env.ADMIN_PASSWORD) throw new HttpError(503, 'admin_not_configured')
    const { password } = await body(request)
    await limit(db, `login:${ip(request)}`, 8, 900)
    if (typeof password !== 'string' || !same(await sign(password, 'compare'), await sign(env.ADMIN_PASSWORD, 'compare'))) throw new HttpError(401, 'wrong_password')
    const exp = String(Date.now() + 12 * 3600e3)
    return json({ ok: true }, 200, { 'set-cookie': cookie(request, `${exp}.${await sign(exp, env.ADMIN_PASSWORD)}`, 12 * 3600) })
  }
  if (path.startsWith('/admin/')) {
    await requireAdmin(request, env)
    if (path === '/admin/logout' && method === 'POST') return json({ ok: true }, 200, { 'set-cookie': cookie(request, '', 0) })
    if (path === '/admin/board' && method === 'GET') {
      const from = addDays(kyivNow().date, -1)
      const [orders, items, products] = await db.batch([
        db.prepare('SELECT * FROM orders WHERE date >= ? ORDER BY date, slot, id').bind(from),
        db.prepare(`${ITEMS} JOIN orders o ON o.token = i.token WHERE o.date >= ?`).bind(from),
        db.prepare('SELECT * FROM products ORDER BY id')
      ])
      return json({ orders: orders.results.map((o) => ({ ...o, items: items.results.filter((i) => i.token === o.token) })), products: products.results })
    }
    if (method === 'PATCH' && (m = path.match(/^\/admin\/orders\/(\d+)$/))) {
      const { status } = await body(request)
      const row = await db.prepare('SELECT token, status FROM orders WHERE id = ?').bind(Number(m[1])).first()
      if (!row) throw new HttpError(404, 'not_found')
      // A cancelled order has given its flowers back, so it stays cancelled.
      if (!STATUSES.includes(status) || row.status === 'cancelled') throw new HttpError(422, 'invalid')
      if (status === 'cancelled') await cancel(db, row.token)
      else await db.prepare(`UPDATE orders SET status = ? WHERE id = ? AND status <> 'cancelled'`).bind(status, Number(m[1])).run()
      return json({ ok: true })
    }
    if (method === 'PATCH' && (m = path.match(/^\/admin\/products\/(\d+)$/))) {
      const b = await body(request)
      const [price, large, stock] = [b.price, b.price_large, b.stock].map(Number)
      if (![price, large, stock].every((x) => Number.isInteger(x) && x <= 1000000) || price < 1 || large < 1 || stock < 0) throw new HttpError(422, 'invalid')
      const r = await db.prepare('UPDATE products SET price = ?, price_large = ?, stock = ?, is_active = ? WHERE id = ?').bind(price, large, stock, b.is_active ? 1 : 0, Number(m[1])).run()
      if (!r.meta.changes) throw new HttpError(404, 'not_found')
      return json({ ok: true })
    }
  }
  throw new HttpError(404, 'not_found')
}

// shortcut: the schema is created on the first request, switch to `wrangler d1 migrations` once it has to change on live data
let ready
const prepare = (db) => (ready ||= db.batch(schema.replace(/--.*$/gm, '').split(/;\s*$/m).map((s) => s.trim()).filter(Boolean).map((s) => db.prepare(s)))
  .catch((e) => { ready = null; throw e }))

// Pages are saved HTML files. `/` picks the language, private addresses get an empty page that the app fills in, an unknown address is a real 404.
function page(request, env, url) {
  if (url.pathname === '/') {
    const lang = request.headers.get('cookie')?.match(/\blang=(uk|en)\b/)?.[1] || (/^(uk|ru)/i.test(request.headers.get('accept-language') || 'uk') ? 'uk' : 'en')
    return new Response(null, { status: 302, headers: { location: `/${lang}${url.search}`, vary: 'accept-language, cookie' } })
  }
  const own = url.pathname.match(/^\/(uk|en)\/(?:admin|order\/[^/]+)\/?$/)
  return env.ASSETS.fetch(own ? new Request(new URL(`/${own[1]}/shell`, url), request) : request)
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/api/')) return page(request, env, url)
    try {
      await prepare(env.DB)
      return await route(request, env, request.method, url.pathname.slice(4))
    } catch (e) {
      if (e instanceof HttpError) return json(e.body, e.status)
      console.error(e)
      return json({ error: 'server_error' }, 500)
    }
  }
}
