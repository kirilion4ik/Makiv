// The same file in every site of the portfolio: tags of the head, the start of the app, focus and broken downloads.
import { nextTick } from 'vue'

// ---------- head: tools/pages.mjs saves these tags into the HTML, so they work without scripts too

const make = ([tag, attrs]) => {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries({ ...attrs, 'data-head': '' })) el.setAttribute(k, v)
  return el
}
export function head({ path, locale, title, text, site, hidden = false }) {
  const at = (l) => `${location.origin}/${l}${path.slice(3)}`.replace(/\/$/, '')
  document.documentElement.lang = locale
  document.title = title
  document.head.querySelectorAll('[data-head]').forEach((el) => el.remove())
  document.head.append(...[
    ['meta', { name: 'description', content: text }],
    ...(hidden ? [['meta', { name: 'robots', content: 'noindex' }]] : [
      ['link', { rel: 'canonical', href: at(locale) }],
      ['link', { rel: 'alternate', hreflang: 'uk', href: at('uk') }],
      ['link', { rel: 'alternate', hreflang: 'en', href: at('en') }],
      ['link', { rel: 'alternate', hreflang: 'x-default', href: at('uk') }]
    ]),
    ...Object.entries({ type: 'website', site_name: site, locale: locale === 'uk' ? 'uk_UA' : 'en_GB', ...(!hidden && { url: at(locale) }), title, description: text, image: `${location.origin}/og-${locale}.jpg`, 'image:width': 1200, 'image:height': 630 })
      .map(([k, v]) => ['meta', { property: `og:${k}`, content: v }]),
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }]
  ].map(make))
}

// A style file that failed once must not stop the page: it is asked for again, and only a second failure is shown.
addEventListener('vite:preloadError', (e) => {
  const file = e.payload?.message?.match(/CSS for (\S+)/)?.[1]
  if (!file) return
  e.preventDefault()
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = `${file}?again`
  link.onerror = () => window.broken()
  document.head.append(link)
})

// ---------- start: the saved HTML of the page stays on the screen until the app can draw the same page

let done
export const shown = new Promise((r) => (done = r))
export async function start(app, router, data) {
  app.use(router)
  await router.isReady()
  await Promise.race([data, new Promise((r) => setTimeout(r, 3000))])
  app.mount('#app')
  await nextTick()
  done()
}

// A new page or a section was opened: the keyboard goes on from there.
export async function settle(to, from, same) {
  if (!from.name || (same && (!to.hash || to.hash === from.hash))) return
  await shown
  await nextTick()
  const el = document.querySelector(to.hash || 'main')
  if (!el) return
  el.tabIndex = -1
  el.focus({ preventScroll: true })
}
