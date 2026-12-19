import { computed, reactive, ref, watch } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import uk from './locales/uk.json'
import en from './locales/en.json'

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({ ignoreMobileResize: true })
export { gsap, ScrollTrigger }

// ---------- language

const texts = { uk, en }
export const LOCALES = ['uk', 'en']
export const locale = ref('uk')
export function t(key, vars = {}, other = key) {
  const s = key.split('.').reduce((o, k) => o?.[k], texts[locale.value])
  return typeof s === 'string' ? s.replace(/\{(\w+)\}/g, (_, k) => vars[k]) : s ?? other
}
export const tr = (row, field) => row?.[`${field}_${locale.value}`] ?? ''
const tag = computed(() => (locale.value === 'uk' ? 'uk-UA' : 'en-GB'))
export const money = (n) => `${new Intl.NumberFormat(tag.value).format(n)} ₴`
export const count = (n) => t(`count.${new Intl.PluralRules(tag.value).select(n)}`, { n })
// dates are plain YYYY-MM-DD strings
export const day = (date, options = { day: 'numeric', month: 'long' }) =>
  new Intl.DateTimeFormat(tag.value, { ...options, timeZone: 'UTC' }).format(new Date(`${date}T00:00Z`))
export const slotText = (s) => `${s}:00–${s + 3}:00`

// ---------- api

export async function api(path, { method = 'GET', body } = {}) {
  let res
  let data = null
  try {
    res = await fetch(`/api${path}`, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body && JSON.stringify(body) })
    data = await res.json()
  } catch {}
  if (!res?.ok || !data) throw Object.assign(new Error(data?.error || 'network'), { status: res?.status, fields: data?.fields })
  return data
}
export const errorText = (e) => t(`errors.${uk.errors[e.message] ? e.message : 'server_error'}`)

export const shop = reactive({ state: 'loading', products: [], days: [], today: '', fee: 0 })
export async function loadShop() {
  if (!shop.products.length) shop.state = 'loading'
  try {
    Object.assign(shop, await api('/shop'), { state: 'ready' })
  } catch {
    if (!shop.products.length) shop.state = 'error'
  }
}
export const COLORS = ['coral', 'pink', 'white', 'red', 'mix']
export const FLOWER = { coral: 'peach', pink: 'ranun', white: 'white', red: 'anemone', mix: 'dahlia' }

// ---------- cart: kept in this browser, prices always come from the server

const stored = (() => {
  try {
    const c = JSON.parse(localStorage.getItem('makiv_cart'))
    return Array.isArray(c?.items) ? { items: c.items, note: String(c.note || '') } : null
  } catch {}
})()
export const cart = reactive({ open: false, items: [], note: '', ...stored })
watch(() => [cart.items, cart.note], () => localStorage.setItem('makiv_cart', JSON.stringify({ items: cart.items, note: cart.note })), { deep: true })
export const lines = computed(() => cart.items.flatMap((item) => {
  const product = shop.products.find((p) => p.id === item.id)
  return product ? [{ item, product, price: item.size === 'large' ? product.price_large : product.price }] : []
}))
export const subtotal = computed(() => lines.value.reduce((sum, l) => sum + l.price * l.item.qty, 0))
export const inCart = computed(() => lines.value.reduce((sum, l) => sum + l.item.qty, 0))
// Both sizes are made from the same stock.
export const left = (p) => p.stock - cart.items.reduce((sum, i) => sum + (i.id === p.id ? i.qty : 0), 0)
export function add(p, size, qty = 1) {
  const n = Math.min(qty, left(p))
  if (n < 1) return
  const same = cart.items.find((i) => i.id === p.id && i.size === size)
  if (same) same.qty += n
  else cart.items.push({ id: p.id, size, qty: n })
}
export const remove = (item) => cart.items.splice(cart.items.indexOf(item), 1)

// The nearest delivery window: "tomorrow, 12:00–15:00"
export const soonest = computed(() => {
  const i = shop.days.findIndex((d) => d.slots.length)
  if (i < 0) return ''
  return `${i < 2 ? t(i ? 'delivery.tomorrow' : 'delivery.today') : day(shop.days[i].date)}, ${slotText(shop.days[i].slots[0])}`
})

// ---------- motion: the system setting decides until the visitor uses the switch. index.html reads both before the first paint.

const KEY = 'makiv_motion'
const asked = new URLSearchParams(location.search).get('motion')
if (asked === 'on' || asked === 'off') localStorage.setItem(KEY, asked)
export const calm = document.documentElement.classList.contains('calm')
export const hushed = calm && !localStorage.getItem(KEY) // off only because of the system
export function setMotion(on) {
  localStorage.setItem(KEY, on ? 'on' : 'off')
  const url = new URL(location.href)
  url.searchParams.delete('motion')
  history.replaceState(history.state, '', url)
  location.reload()
}

// ---------- way back to the portfolio

export const portfolio = () => `https://kirilion${import.meta.env.VITE_COPY ?? ''}.kirilion4ik0608.workers.dev/${locale.value}#makiv`

// Letters open like a bud: thin and plain at first, heavy and flared at the end.
export const bloom = (el, vars = {}) => gsap.fromTo(el, { '--wght': 150, '--flar': 0, '--volm': 0 }, { '--wght': 800, '--flar': 100, '--volm': 100, duration: 1.8, ease: 'power3.out', ...vars })

// A flower jumps from the pressed button into the cart.
export function fly(from, product) {
  const to = document.querySelector('.bag')
  if (calm || !to) return
  const [a, b] = [from.getBoundingClientRect(), to.getBoundingClientRect()]
  const img = Object.assign(new Image(), { src: `/flowers/${FLOWER[product.color]}-s.webp`, alt: '' })
  img.className = 'fly'
  document.body.append(img)
  gsap.set(img, { x: a.left + a.width / 2, y: a.top + a.height / 2, xPercent: -50, yPercent: -50, scale: 0.2 })
  gsap.timeline({ onComplete: () => img.remove() })
    .to(img, { scale: 1, duration: 0.35, ease: 'power3.out' })
    .to(img, { x: b.left + b.width / 2, duration: 0.75, ease: 'power1.in' }, 0.2)
    .to(img, { y: b.top + b.height / 2, duration: 0.75, ease: 'power3.out' }, 0.2)
    .to(img, { rotation: 300, scale: 0.12, duration: 0.75, ease: 'power2.in' }, 0.2)
    .fromTo(to, { scale: 1.35 }, { scale: 1, duration: 0.6, ease: 'power3.out', clearProps: 'scale' })
}

// The photo that travels between a list and its own page when the page changes.
export const morph = ref('')
