<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { LOCALES, ScrollTrigger, calm, cart, gsap, inCart, locale, portfolio, setMotion, t } from './app.js'
import CartDrawer from './components/CartDrawer.vue'
import Flower from './components/Flower.vue'

const route = useRoute()
const foot = ref(null)
const admin = computed(() => route.name === 'admin')
const home = computed(() => ({ name: 'home', params: { locale: locale.value } }))
// The same page in the other language, with its choices and its place
const there = (l) => ({ name: route.name || 'home', params: { ...route.params, locale: l }, query: route.query, hash: route.hash })

// The header lies on the colour at the top, leaves while reading down and comes back on the way up.
const top = ref(true)
const away = ref(false)
let last = 0
let size
let ctx
function scrolled() {
  const y = scrollY
  top.value = y < 40
  if (Math.abs(y - last) > 6) {
    away.value = y > last && y > 200
    last = y
  }
}
onMounted(() => {
  addEventListener('scroll', scrolled, { passive: true })
  // Late data changes the page height, so the scroll scenes have to be measured again.
  let wait
  size = new ResizeObserver(() => {
    clearTimeout(wait)
    wait = setTimeout(() => ScrollTrigger.refresh(), 150)
  })
  size.observe(document.body)
  if (calm) return
  ctx = gsap.context(() => {
    gsap.utils.toArray('.row .flower').forEach((el, i) => gsap.fromTo(el, { yPercent: 95, rotation: i % 2 ? 70 : -70 }, { yPercent: 0, rotation: 0, ease: 'none', scrollTrigger: { trigger: foot.value, start: `top+=${i * 25} 85%`, end: 'bottom bottom', scrub: 0.8 } }))
  }, foot.value)
})
onBeforeUnmount(() => {
  removeEventListener('scroll', scrolled)
  size.disconnect()
  ctx?.revert()
})
</script>

<template>
  <header class="bar" :class="{ solid: !top, away }" @focusin="away = false">
    <RouterLink class="brand big" :to="home">{{ t('brand') }}</RouterLink>
    <nav v-if="!admin" class="links" :aria-label="t('nav.main')">
      <RouterLink v-for="h in ['bouquets', 'card', 'delivery']" :key="h" :to="{ ...home, hash: `#${h}` }">{{ t(`nav.${h}`) }}</RouterLink>
    </nav>
    <div class="langs" role="group" :aria-label="t('nav.language')">
      <RouterLink v-for="l in LOCALES" :key="l" :to="there(l)" replace :lang="l" :hreflang="l">{{ l === 'uk' ? 'Укр' : 'Eng' }}</RouterLink>
    </div>
    <button v-if="!admin" class="bag" type="button" @click="cart.open = true">{{ t('nav.cart') }}<span v-if="inCart" class="num">{{ inCart }}</span></button>
  </header>

  <main><RouterView /></main>

  <footer ref="foot" class="foot" :class="{ plain: admin }">
    <template v-if="!admin">
      <h2>{{ t('foot.title') }}</h2>
      <p class="lead num">{{ t('foot.address') }}<br />{{ t('foot.hours') }}<br /><a href="tel:+380440000000">+380 44 000 00 00</a></p>
    </template>
    <div class="small">
      <p>{{ t('demo') }}</p>
      <a class="link" :href="portfolio()">{{ t('back') }}</a>
      <button class="link" type="button" @click="setMotion(calm)">{{ t(calm ? 'motion.on' : 'motion.off') }}</button>
    </div>
    <div v-if="!admin" class="row" aria-hidden="true"><Flower v-for="f in ['dahlia', 'white', 'anemone', 'sun', 'ranun', 'peach']" :key="f" :name="f" sizes="22vw" lazy /></div>
  </footer>

  <CartDrawer />
</template>

<style scoped>
.bar { position: fixed; inset: 0 0 auto; z-index: 20; display: flex; align-items: center; gap: 0.4rem 1.8rem; height: var(--bar); padding: 0 var(--edge); transition: transform 0.6s var(--ease), background-color 0.4s; view-transition-name: bar; }
.bar.solid { background: var(--paper); }
.bar.away { transform: translateY(-100%); }
.brand { font-size: 1.55rem; text-decoration: none; white-space: nowrap; }
.links { display: flex; gap: 1.7rem; margin-left: auto; }
.links a { display: flex; align-items: center; min-height: 44px; font-weight: 600; text-decoration: none; }
.links a:hover { text-decoration: underline; text-decoration-thickness: 2px; }
.langs { display: flex; margin-left: auto; }
.links + .langs { margin-left: 0; }
.langs a { display: inline-grid; place-items: center; color: inherit; text-decoration: none; min-width: 44px; min-height: 44px; border: 0; background: none; font-size: 0.95rem; font-weight: 600; }
.langs a[aria-current] { text-decoration: underline; text-underline-offset: 0.35em; text-decoration-thickness: 2px; }
.bag { display: inline-flex; align-items: center; gap: 0.6rem; min-height: 46px; padding: 0 1.2rem; border: 0; border-radius: 23px; background: var(--ink); color: var(--white); font-weight: 600; transition: background-color 0.3s, border-radius 0.5s var(--ease); }
.bag:hover { background: var(--poppy); border-radius: 10px; }
.bag span { min-width: 1.7em; padding: 0 0.4em; border-radius: 1em; background: var(--white); color: var(--ink); line-height: 1.7; text-align: center; }

.foot { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2.5rem 3rem; align-items: end; overflow: hidden; padding: clamp(4rem, 9vw, 8rem) var(--edge) 0; background: var(--sky); }
.small { grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0.4rem 2rem; }
.small p { max-width: 72ch; }
.row { grid-column: 1 / -1; display: flex; justify-content: center; align-items: end; margin: 0 calc(var(--edge) * -1); height: 15vw; }
.row .flower { flex: none; width: 21vw; height: 21vw; margin: 0 -1.6vw -5vw; object-fit: contain; }
.foot.plain { padding: 1.2rem var(--edge); background: var(--paper); }
@media (max-width: 860px) {
  .links { display: none; }
  .links + .langs { margin-left: auto; }
  .bar { gap: 0.5rem; }
  .brand { font-size: 1.3rem; }
  .bag { padding: 0 1rem; }
  .foot { grid-template-columns: minmax(0, 1fr); gap: 1.8rem; }
  .row { height: 26vw; }
  .row .flower { width: 34vw; height: 34vw; margin: 0 -3vw -8vw; }
}
@media (max-width: 359px) { .brand { font-size: 1.05rem; } .langs a { min-width: 36px; } .bag { padding: 0 0.7rem; } }
</style>
