import { createApp, nextTick } from 'vue'
import { createRouter, createWebHistory, RouterView } from 'vue-router'
import { calm, cart, loadShop, locale, morph, t } from './app.js'
import { head, settle, shown, start } from './page.js'
import App from './App.vue'
import '@fontsource-variable/commissioner/full.css'
import './styles.css'

const children = [
  { path: '', name: 'home', component: () => import('./views/HomeView.vue') },
  { path: 'bouquets/:slug', name: 'bouquet', component: () => import('./views/BouquetView.vue') },
  { path: 'checkout', name: 'checkout', component: () => import('./views/CheckoutView.vue') },
  { path: 'order/:token', name: 'order', component: () => import('./views/OrderView.vue'), meta: { hidden: true } },
  { path: 'admin', name: 'admin', component: () => import('./views/AdminView.vue'), meta: { hidden: true } },
  { path: ':rest(.*)*', name: 'lost', component: () => import('./views/LostView.vue'), meta: { hidden: true } }
]
const samePage = (a, b) => a.name === b.name && a.params.slug === b.params.slug

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/uk' }, // on the site itself the Worker picks the language
    { path: '/:locale(uk|en)', component: RouterView, children },
    { path: '/:rest(.*)*', redirect: (to) => `/uk/${to.params.rest.join('/')}` }
  ],
  async scrollBehavior(to, from, saved) {
    await shown
    if (saved) return saved
    if (to !== from && samePage(to, from) && to.hash === from.hash) return
    if (to.hash) return { el: to.hash, behavior: calm || to.name !== from.name ? 'auto' : 'smooth' }
    return samePage(to, from) ? undefined : { top: 0 }
  }
})

// Page change: the browser morphs the old page into the new one, the bouquet photo keeps its place in between.
let ready
router.beforeResolve(async (to, from) => {
  locale.value = to.params.locale
  cart.open = false
  if (calm || !from.name || samePage(to, from) || !document.startViewTransition) return
  morph.value = to.params.slug || from.params.slug || ''
  await nextTick()
  await new Promise((go) => {
    const change = document.startViewTransition(() => new Promise((done) => {
      ready = done
      go()
    }))
    change.ready.catch(() => {})
    change.finished.finally(() => (morph.value = ''))
  })
})
router.onError((e, to) => { ready?.(); window.broken(to.fullPath) })
router.afterEach(async (to, from) => {
  document.cookie = `lang=${locale.value};path=/;max-age=31536000;samesite=lax`
  if (to.name !== 'bouquet') head({ path: to.path, locale: locale.value, title: t(`seo.${to.name}`), text: t(`seo.${to.name}Text`, {}, t('seo.description')), site: t('brand'), hidden: to.meta.hidden })
  settle(to, from, samePage(to, from))
  await nextTick()
  setTimeout(() => ready?.(), 40) // the router scrolls first
})

start(createApp(App), router, loadShop())
