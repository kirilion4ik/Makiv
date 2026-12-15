import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { unstable_startWorker } from 'wrangler'

let worker
let shop
const call = async (path, { method = 'GET', body, cookie, type = 'application/json', ip = '10.0.0.1' } = {}) => {
  const r = await worker.fetch(`http://localhost/api${path}`, {
    method,
    headers: { 'cf-connecting-ip': ip, ...(body && { 'content-type': type }), ...(cookie && { cookie }) },
    body: body && JSON.stringify(body)
  })
  return { status: r.status, data: await r.json(), cookie: r.headers.get('set-cookie')?.split(';')[0] }
}
const post = (path, body, more) => call(path, { method: 'POST', body, ...more })
const buyer = { name: 'Тест', phone: '+380 44 000 00 01', agree: true, way: 'delivery', address: 'вул. Тестова, 1' }
const stock = async (id) => (await call('/shop')).data.products.find((p) => p.id === id).stock
const slots = async (date) => (await call('/shop')).data.days.find((d) => d.date === date).slots

before(async () => {
  worker = await unstable_startWorker({
    config: 'wrangler.jsonc',
    bindings: { ADMIN_PASSWORD: { type: 'plain_text', value: 'test-password' } },
    dev: { persist: false, server: { port: 0 }, inspector: false, logLevel: 'error' }
  })
  shop = (await call('/shop')).data
})
after(() => worker.dispose())

test('two buyers racing for the last bouquets: one order, one refusal, nothing lost', async () => {
  const date = shop.days[2].date
  const body = { ...buyer, date, slot: 9, items: [{ id: 11, size: 'normal', qty: 2 }, { id: 11, size: 'large', qty: 1 }] } // 3 of 5
  const both = await Promise.all([post('/orders', body), post('/orders', body)])
  assert.deepEqual(both.map((r) => r.status).sort(), [201, 409])
  assert.equal(both.find((r) => r.status === 409).data.error, 'out_of_stock')
  assert.equal(await stock(11), 2)

  const { token } = both.find((r) => r.status === 201).data
  const order = (await call(`/orders/${token}`)).data
  assert.equal(order.total, 1190 * 2 + 1850 + 150)
  assert.equal(order.phone, undefined)

  // two clicks on cancel give the flowers back once
  const two = await Promise.all([post(`/orders/${token}/cancel`, {}), post(`/orders/${token}/cancel`, {})])
  assert.ok(two.some((r) => r.status === 200))
  assert.equal(await stock(11), 5)
})

test('a window takes eight orders and opens again after a cancel', async () => {
  const date = shop.days[3].date
  const body = { ...buyer, way: 'pickup', date, slot: 12, items: [{ id: 3, size: 'normal', qty: 1 }] }
  const made = []
  for (let i = 0; i < 8; i++) made.push(await post('/orders', body, { ip: '10.0.0.2' }))
  assert.ok(made.every((r) => r.status === 201))
  assert.ok(!(await slots(date)).includes(12))
  const ninth = await post('/orders', body, { ip: '10.0.0.2' })
  assert.deepEqual([ninth.status, ninth.data.error], [409, 'slot_gone'])
  assert.equal(await stock(3), 7) // the refused order took nothing
  assert.equal((await call(`/orders/${made[0].data.token}`)).data.total, 690) // pickup has no fee
  await post(`/orders/${made[0].data.token}/cancel`, {})
  assert.ok((await slots(date)).includes(12))
})

test('bad input is refused', async () => {
  const good = { ...buyer, date: shop.days[4].date, slot: 9, items: [{ id: 1, size: 'normal', qty: 1 }] }
  const bad = (extra) => post('/orders', { ...good, ...extra }, { ip: '10.0.0.3' })
  assert.deepEqual((await bad({ name: '', phone: 'abc', address: '', agree: false, slot: 10 })).data.fields, { name: 'required', phone: 'phone', address: 'required', agree: 'required', slot: 'slot' })
  for (const date of ['2020-01-01', '2999-01-01', 'zzzz']) assert.equal((await bad({ date })).data.error, 'slot_gone')
  for (const items of [[], null, [{ id: 1, size: 'huge', qty: 1 }], [{ id: 1, size: 'normal', qty: -2 }], [{ id: 1, size: 'normal', qty: 0.5 }], [{ id: 1, size: 'normal', qty: 15 }, { id: 1, size: 'normal', qty: 15 }]]) assert.equal((await bad({ items })).data.error, 'bad_cart')
  assert.equal((await bad({ items: [{ id: 99, size: 'normal', qty: 1 }] })).status, 409)
  assert.equal((await call('/orders', { method: 'POST', body: good, type: 'text/plain' })).status, 415)
  assert.equal(await stock(1), 9)
})

test('admin needs the password, moves orders along and changes products', async () => {
  assert.equal((await call('/admin/board')).status, 401)
  assert.equal((await call('/admin/board', { cookie: `makiv_admin=${Date.now() + 1e6}.${'0'.repeat(64)}` })).status, 401)
  assert.equal((await post('/admin/login', { password: 'nope' })).status, 401)
  const { cookie } = await post('/admin/login', { password: 'test-password' })
  const { token } = (await post('/orders', { ...buyer, date: shop.days[5].date, slot: 15, items: [{ id: 4, size: 'large', qty: 2 }] }, { ip: '10.0.0.4' })).data
  const row = (await call('/admin/board', { cookie })).data.orders.find((o) => o.token === token)
  assert.equal(row.items[0].qty, 2)
  const set = (status) => call(`/admin/orders/${row.id}`, { method: 'PATCH', body: { status }, cookie })
  assert.equal((await set('making')).status, 200)
  assert.equal((await post(`/orders/${token}/cancel`, {})).status, 409) // already being made
  assert.equal((await set('cancelled')).status, 200)
  assert.equal((await set('new')).status, 422)
  assert.equal(await stock(4), 6)

  const save = (body) => call('/admin/products/4', { method: 'PATCH', body, cookie })
  assert.equal((await save({ price: 0, price_large: 10, stock: 1, is_active: true })).status, 422)
  assert.equal((await save({ price: 1500, price_large: 2400, stock: 0, is_active: true })).status, 200)
  assert.deepEqual((await call('/shop')).data.products.filter((p) => p.id === 4).map((p) => [p.price, p.stock]), [[1500, 0]])
})
