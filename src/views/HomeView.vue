<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { Flip } from 'gsap/Flip'
import { COLORS, FLOWER, ScrollTrigger, bloom, calm, cart, count, gsap, loadShop, locale, money, shop, soonest, t } from '../app.js'
import Bouquet from '../components/Bouquet.vue'
import Flower from '../components/Flower.vue'
import Photo from '../components/Photo.vue'
import Wake from '../components/Wake.vue'

gsap.registerPlugin(Flip)

const WIDE = ['ranunculus', 'white-tulips', 'dahlias'] // their photos hold a wide crop, and the grid closes without holes
// How near a flower is: near ones pass the visitor faster and answer the pointer more.
const BED = [['sun', 0.5], ['white', 0.3], ['ranun', 0.7], ['anemone', 0.9], ['dahlia', 0.6], ['peach', 1]]
const WORLD = { coral: ['#f27a48', '#360a17'], pink: ['#8c1d3f', '#ffffff'], white: ['#1f5d46', '#ffffff'], red: ['#f3b6c4', '#360a17'], mix: ['#f6c83f', '#360a17'] }

const root = ref(null)
const route = useRoute()
const router = useRouter()
const color = ref(COLORS.includes(route.query.color) ? route.query.color : '')
watch(color, (c) => { if (route.name === 'home') router.replace({ query: { color: c || undefined }, hash: route.hash }) })
const shown = computed(() => shop.products.filter((p) => !color.value || p.color === color.value))
const amount = (c) => shop.products.filter((p) => p.color === c).length

async function filter(c) {
  if (c === color.value) return
  const state = calm ? null : Flip.getState(root.value.querySelectorAll('.bouquet'))
  color.value = c
  await nextTick()
  if (state) {
    Flip.from(state, {
      targets: root.value.querySelectorAll('.bouquet'), duration: 0.8, ease: 'power3.inOut', scale: true,
      onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, scale: 0.7 }, { autoAlpha: 1, scale: 1, duration: 0.7, ease: 'power3.out', delay: 0.15 })
    })
  }
}
function open(c) {
  color.value = c
  nextTick(() => root.value.querySelector('#bouquets').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }))
}

let ctx
let point
onMounted(() => {
  if (calm) return
  ctx = gsap.context((self) => {
    const $ = (q) => self.selector(q)
    const beds = $('.bed')

    // ---- hero: the flowers open one after another, then the page walks through the bouquet
    gsap.from('.bed .flower', { scale: 0, rotation: (i) => (i % 2 ? 160 : -160), duration: 1.9, ease: 'power3.out', stagger: 0.09 })
    gsap.to('.bed .sway', { rotation: (i) => (i % 2 ? -9 : 9), duration: (i) => 5 + i, ease: 'sine.inOut', yoyo: true, repeat: -1 })
    bloom('.hero h1', { duration: 2.4 })
    gsap.from('.hero .say', { y: 30, duration: 1, ease: 'power3.out' })
    const walk = gsap.timeline({ defaults: { ease: 'power1.in' }, scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true } })
    beds.forEach((el, i) => {
      const near = BED[i][1]
      const off = (axis) => () => (axis === 'x' ? el.offsetLeft + el.offsetWidth / 2 - innerWidth / 2 : el.offsetTop + el.offsetHeight / 2 - innerHeight / 2) * (0.5 + near * 1.3)
      walk.to(el, { x: off('x'), y: off('y'), scale: 1.5 + near * 1.7, duration: 1 }, 0)
    })
    walk.to('.hero h1', { scale: 1.5, autoAlpha: 0, duration: 0.75 }, 0)
      .to('.hero .say', { autoAlpha: 0, duration: 0.2 }, 0)
    if (matchMedia('(hover: hover)').matches) {
      const moves = beds.map((el, i) => ['x', 'y'].map((a) => [gsap.quickTo(el.firstElementChild, a, { duration: 1.1, ease: 'power3.out' }), 70 * BED[i][1]]))
      point = (e) => moves.forEach(([[x, f], [y]]) => {
        x((0.5 - e.clientX / innerWidth) * f)
        y((0.5 - e.clientY / innerHeight) * f)
      })
      addEventListener('pointermove', point, { passive: true })
    }

    // ---- colours: a big wheel behind the screen, one flower per colour, the whole page is painted with it
    const turns = $('.turn')
    const wheel = gsap.timeline({ defaults: { ease: 'power2.inOut' }, scrollTrigger: { trigger: '.wheel', start: 'top top', end: 'bottom bottom', scrub: 0.6 } })
    turns.forEach((el, i) => {
      const [arm, flower, word, go] = ['.arm', '.flower', '.big', '.btn'].map((q) => el.querySelector(q))
      if (i) {
        wheel.to('.wheel .stage', { backgroundColor: WORLD[COLORS[i]][0], color: WORLD[COLORS[i]][1], duration: 0.8 }, i - 0.9)
          .fromTo(arm, { rotation: 62 }, { rotation: 0, duration: 1, immediateRender: true }, i - 1)
          .fromTo(flower, { rotation: 170 }, { rotation: 0, duration: 1 }, i - 1)
          .fromTo(word, { '--wght': 100, '--flar': 0, '--volm': 0 }, { '--wght': 800, '--flar': 100, '--volm': 100, duration: 0.6 }, i - 0.5)
          .fromTo([word, go], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 }, i - 0.5)
      }
      if (i < turns.length - 1) {
        wheel.to(arm, { rotation: -62, duration: 1 }, i + 0.25 - 0.25)
          .to(flower, { rotation: -170, duration: 1 }, i)
          .to([word, go], { autoAlpha: 0, duration: 0.25 }, i + 0.22)
      }
    })
    wheel.to({}, { duration: 0.35 })

    // ---- the poppy of the delivery part grows while you read
    gsap.timeline({ scrollTrigger: { trigger: '.delivery', start: 'top 70%', end: 'center center', scrub: 0.8 } })
      .fromTo('.grow .flower', { clipPath: 'inset(100% 0% 0% 0%)', yPercent: 12 }, { clipPath: 'inset(0% 0% 0% 0%)', yPercent: 0, ease: 'none' })
    gsap.fromTo('.grow', { rotation: -5 }, { rotation: 5, duration: 4.5, ease: 'sine.inOut', yoyo: true, repeat: -1 })

    // ---- the paper card lands on the photo
    gsap.fromTo('.paper', { yPercent: 55, rotation: 13 }, { yPercent: 0, rotation: -2.5, ease: 'power2.out', scrollTrigger: { trigger: '.card', start: 'top 80%', end: 'center 55%', scrub: 0.8 } })
    gsap.fromTo('.card .photo img', { scale: 1.3, yPercent: -8 }, { scale: 1.1, yPercent: 5, ease: 'none', scrollTrigger: { trigger: '.card', start: 'top bottom', end: 'bottom top', scrub: true } })

    $('[data-roll]').forEach((el) => gsap.fromTo(el, { rotation: -150, xPercent: -30 }, { rotation: 130, xPercent: 30, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.6 } }))
    $('[data-bloom]').forEach((el) => bloom(el, { scrollTrigger: { trigger: el, start: 'top 88%' } }))
  }, root.value)

  // ---- bouquets open from the bottom like a fan
  watch(() => shop.products.length, (n) => n && nextTick(() => ctx.add(() => {
    const els = gsap.utils.toArray('.bouquet .photo')
    gsap.set(els, { clipPath: 'circle(0% at 50% 100%)' })
    ScrollTrigger.batch(els, { start: 'top 94%', once: true, onEnter: (b) => gsap.to(b, { clipPath: 'circle(130% at 50% 100%)', duration: 1.3, ease: 'power3.out', stagger: 0.1, clearProps: 'clipPath' }) })
  })), { immediate: true })
})
onBeforeUnmount(() => {
  if (point) removeEventListener('pointermove', point)
  ctx?.revert()
})
</script>

<template>
  <div ref="root">
    <section class="hero">
      <div class="stage">
        <h1><span>{{ t('hero.one') }}</span> <span>{{ t('hero.two') }}</span></h1>
        <span v-for="[f] in BED" :key="f" class="bed" :class="f"><span class="near"><span class="sway"><Flower :name="f" sizes="45vw" /></span></span></span>
        <div class="say">
          <p class="lead">{{ t('hero.text') }}</p>
          <RouterLink class="btn" :to="{ name: 'home', params: { locale }, hash: '#color' }">{{ t('hero.button') }}</RouterLink>
          <Wake />
        </div>
      </div>
    </section>

    <section id="color" class="wheel" aria-labelledby="colors">
      <div class="stage">
        <h2 id="colors" class="title">{{ t('colors.title') }}</h2>
        <ul>
          <li v-for="c in COLORS" :key="c" class="turn" :style="{ '--bg': WORLD[c][0], '--fg': WORLD[c][1] }">
            <span class="arm"><Flower :name="FLOWER[c]" sizes="(max-width: 760px) 90vw, 50vw" /></span>
            <strong class="big">{{ t(`colors.${c}`) }}</strong>
            <button class="btn" type="button" :disabled="shop.state === 'loading'" @click="open(c)">{{ shop.state === 'ready' ? t('colors.show', { count: count(amount(c)) }) : t(shop.state === 'loading' ? 'list.loading' : 'list.show') }}</button>
          </li>
        </ul>
      </div>
    </section>

    <section id="bouquets" class="list">
      <div class="head">
        <h2 data-bloom>{{ t('list.title') }}</h2>
        <fieldset v-if="shop.state === 'ready'">
          <legend class="hidden">{{ t('colors.label') }}</legend>
          <label v-for="c in ['', ...COLORS]" :key="c" class="pick"><input type="radio" name="color" :checked="c === color" @change="filter(c)" /><span>{{ t(`colors.${c || 'all'}`) }}</span></label>
        </fieldset>
      </div>
      <p v-if="shop.state === 'loading'" class="lead" role="status">{{ t('list.loading') }}</p>
      <p v-else-if="shop.state === 'error'">{{ t('shopError') }} <button class="link" type="button" @click="loadShop">{{ t('retry') }}</button></p>
      <template v-else>
      <p class="ship num" :data-live="t('loading')">{{ t('delivery.price') }}: <b>{{ money(shop.fee) }}</b>. {{ t('delivery.next') }}: <b>{{ soonest || t('delivery.full') }}</b>.</p>
      <p class="hidden" role="status">{{ count(shown.length) }}</p>
      <div v-if="!shown.length" class="nothing"><p class="lead">{{ t('list.nothing') }}</p><button class="btn" type="button" @click="filter('')">{{ t('list.all') }}</button></div>
      <ul v-else><Bouquet v-for="p in shown" :key="p.id" :product="p" :wide="WIDE.includes(p.slug)" /></ul>
      </template>
    </section>

    <section id="card" class="card">
      <Photo name="card" sizes="100vw" at="50% 62%" />
      <div>
        <h2 data-bloom>{{ t('card.title') }}</h2>
        <p class="lead">{{ t('card.text') }}</p>
        <div class="words"><button v-for="w in t('card.ready')" :key="w" class="btn btn--quiet" type="button" @click="cart.note = w">{{ w }}</button></div>
      </div>
      <div class="paper">
        <label class="hidden" for="note">{{ t('card.label') }}</label>
        <textarea id="note" v-model="cart.note" maxlength="300" :placeholder="t('card.hint')" />
        <p aria-live="polite">{{ cart.note.trim() ? t('card.saved') : '' }}</p>
      </div>
    </section>

    <section id="delivery" class="delivery">
      <Flower name="dahlia" data-roll sizes="20vw" lazy />
      <div>
        <h2 data-bloom>{{ t('delivery.title') }}</h2>
        <p class="lead">{{ t('delivery.text') }}</p>
        <dl v-if="shop.state === 'ready'" class="num" :data-live="t('loading')">
          <div class="first"><dt>{{ t('delivery.next') }}</dt><dd>{{ soonest || t('delivery.full') }}</dd></div>
          <div><dt>{{ t('delivery.price') }}</dt><dd>{{ money(shop.fee) }}</dd></div>
          <div><dt>{{ t('delivery.pickup') }}</dt><dd>{{ t('delivery.free') }}</dd></div>
          <div><dt>{{ t('delivery.pay') }}</dt><dd>{{ t('delivery.payValue') }}</dd></div>
        </dl>
      </div>
      <span class="grow"><Flower name="orange" sizes="(max-width: 760px) 70vw, 40vw" lazy /></span>
    </section>
  </div>
</template>

<style scoped>
.stage { position: sticky; top: 0; height: 100svh; overflow: hidden; }

.hero { height: 250svh; }
.hero .stage { background: var(--sky); }
h1 { position: absolute; inset: 0; display: grid; align-content: center; justify-items: center; padding-bottom: 15svh; font-size: min(22vw, 38svh); line-height: 0.82; letter-spacing: -0.045em; text-align: center; }
h1 span:first-child { margin-right: 12vw; }
h1 span:last-child { margin-left: 6vw; }
.bed { position: absolute; aspect-ratio: 1; }
.bed span { display: block; height: 100%; }
.bed .flower { width: 100%; height: 100%; object-fit: contain; }
.sun { width: 25vw; left: -3vw; top: 5svh; }
.white { width: 16vw; right: 8vw; top: 11svh; }
.ranun { width: 13vw; left: 8vw; top: 37svh; }
.anemone { width: 14vw; left: 78vw; top: 43svh; }
.dahlia { width: 12vw; left: 53vw; bottom: 1svh; }
.peach { width: 38vw; right: -11vw; bottom: -20svh; }
.say { position: absolute; left: var(--edge); bottom: clamp(1.4rem, 5svh, 3rem); display: grid; justify-items: start; gap: 1rem; max-width: 26rem; }
.say .btn { min-height: 64px; padding-inline: 2.2rem; font-size: 1.25rem; }
.say .lead { font-weight: 550; line-height: 1.3; }

/* slides over the flowers while they fly apart */
.wheel { position: relative; z-index: 1; height: 480svh; margin-top: -100svh; }
.wheel .stage { background: var(--coral); }
.title { position: absolute; z-index: 2; left: var(--edge); right: var(--edge); top: calc(var(--bar) + 1svh); font-size: clamp(1.5rem, 2.4vw, 2.3rem); letter-spacing: -0.01em; }
.turn { position: absolute; inset: 0; pointer-events: none; }
.turn .btn { pointer-events: auto; }
.arm { position: absolute; inset: 0; display: grid; place-items: center; transform-origin: 50% 190%; }
.arm .flower { width: min(50vw, 64svh); height: min(50vw, 64svh); margin-top: 30svh; object-fit: contain; }
.turn .big { position: absolute; z-index: 1; left: 0; right: 0; top: calc(var(--bar) + 7svh); font-size: min(17vw, 34svh); line-height: 0.9; text-align: center; }
.turn .btn { position: absolute; z-index: 2; left: var(--edge); bottom: clamp(1.4rem, 5svh, 3rem); background: var(--white); color: var(--ink); }
.turn .btn:hover { background: var(--ink); color: var(--white); }
.turn .btn:disabled { background: var(--white); color: var(--ink); }

.list { padding: clamp(4rem, 9vw, 8rem) var(--edge); }
.head { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: 1.4rem 2rem; margin-bottom: clamp(1.8rem, 4vw, 3.2rem); }
.head fieldset { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.list ul { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-flow: dense; gap: clamp(1.8rem, 3vw, 3rem) clamp(0.9rem, 1.6vw, 1.6rem); }

.ship { margin: -0.6rem 0 1.8rem; }
.nothing { display: grid; justify-items: start; gap: 1rem; min-height: 30svh; align-content: start; }

.card { position: relative; display: grid; grid-template-columns: 1fr 1fr; gap: 2rem clamp(2rem, 6vw, 7rem); align-items: center; min-height: 100svh; padding: clamp(5rem, 10vw, 8rem) var(--edge); overflow: hidden; color: var(--white); isolation: isolate; }
.card > .photo { position: absolute; inset: 0; z-index: -2; background: #1f1613; }
.card::before { content: ''; position: absolute; inset: 0; z-index: -1; background: linear-gradient(90deg, rgb(24 10 10 / 0.86) 20%, rgb(24 10 10 / 0.5) 60%, rgb(24 10 10 / 0.15)); }
.card > div:not(.paper) { display: grid; justify-items: start; gap: 1.4rem; }
.card h2 { font-size: clamp(2.3rem, 5vw, 4.6rem); }
.card .lead { max-width: 34ch; }
.words { display: flex; flex-wrap: wrap; gap: 0.6rem; }
.words .btn { min-height: 48px; padding: 0.4rem 1.2rem; font-size: 1rem; }
.words .btn:hover { background: var(--white); color: var(--ink); box-shadow: none; }
.paper { justify-self: center; display: grid; grid-template-rows: 1fr auto; width: min(100%, 440px); aspect-ratio: 1 / 1.12; padding: 2.2rem 2rem 1.2rem; border-radius: 4px; background: var(--white); color: var(--ink); box-shadow: 0 30px 60px rgb(10 2 4 / 0.45); transform: rotate(-2.5deg); }
.paper textarea { width: 100%; padding: 0; border: 0; background: none; font-size: clamp(1.5rem, 2.2vw, 2rem); font-style: oblique 12deg; line-height: 1.35; resize: none; }
.paper textarea::placeholder { color: #7a5963; }
.paper textarea:focus-visible { outline: none; }
.paper:focus-within { outline: 3px solid var(--sun); outline-offset: 6px; }
.paper p { min-height: 3em; color: var(--soft); font-size: 0.95rem; }

.delivery { position: relative; display: grid; grid-template-columns: 1.25fr 1fr; gap: 2rem; align-items: center; min-height: 100svh; padding: clamp(5rem, 11vw, 10rem) var(--edge) 0; overflow-x: clip; background: var(--orange); }
.delivery > div { display: grid; gap: 1.4rem; padding-bottom: clamp(3rem, 9vw, 8rem); }
.delivery .lead { max-width: 40ch; }
.delivery dl { display: grid; grid-template-columns: repeat(3, auto); justify-content: start; gap: 1.6rem 3rem; margin-top: 1.5rem; }
.delivery .first { grid-column: 1 / -1; }
.delivery dt { font-weight: 600; }
.delivery dd { font-size: 1.5rem; font-weight: 700; line-height: 1.2; }
.delivery .first dd { font-size: clamp(1.8rem, 3.4vw, 3rem); }
[data-roll] { position: absolute; top: 0; left: 58%; width: clamp(110px, 15vw, 230px); translate: 0 -50%; }
.grow { align-self: end; justify-self: center; height: min(78svh, 900px); transform-origin: 50% 100%; }
.grow .flower { height: 100%; object-fit: contain; object-position: 50% 100%; filter: saturate(1.1) brightness(1.08); }

/* Without motion: the same content as calm, ordinary blocks */
.calm .hero { height: 100svh; }
.calm .wheel { height: auto; margin-top: 0; }
.calm .wheel .stage { position: static; height: auto; padding: clamp(3rem, 7vw, 6rem) var(--edge) 0; background: none; }
.calm .title { position: static; margin-bottom: 2rem; font-size: clamp(2.4rem, 6vw, 5rem); }
.calm .wheel ul { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; }
.calm .turn { position: static; display: grid; justify-items: center; gap: 1rem; padding: 1.6rem; border-radius: var(--round); background: var(--bg); color: var(--fg); pointer-events: auto; }
.calm .arm { position: static; }
.calm .arm .flower { width: 180px; height: 180px; margin: 0; }
.calm .turn .big { position: static; font-size: 2.4rem; }
.calm .turn .btn { position: static; padding: 0.6rem 1.2rem; }

@media (max-width: 860px) {
  .hero { height: 200svh; }
  .wheel { height: 360svh; }
  h1 { font-size: min(29vw, 20svh); align-content: start; padding: calc(var(--bar) + 7svh) 0 0; }
  h1 span:first-child { margin-right: 4vw; }
  h1 span:last-child { margin-left: 8vw; }
  .sun { width: 48vw; left: -14vw; top: 55svh; }
  .white { width: 24vw; right: -7vw; top: 29svh; }
  .ranun { width: 34vw; left: -7vw; top: auto; bottom: -3svh; }
  .anemone { width: 23vw; left: 56vw; top: 6.5svh; }
  .dahlia { width: 26vw; left: 33vw; bottom: 1svh; }
  .peach { width: min(88vw, 44svh); right: -22vw; bottom: -5svh; }
  .say { right: var(--edge); max-width: none; top: calc(var(--bar) + 9svh + 2 * 0.82 * min(29vw, 20svh) + 3svh); bottom: auto; z-index: 2; }
  .say .btn { width: 100%; padding-inline: 1rem; font-size: 1.15rem; }
  .arm .flower { width: 92vw; height: 92vw; margin-top: 8svh; }
  .turn .big { top: calc(var(--bar) + 10svh); font-size: 17.5vw; }
  .list ul { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .card { grid-template-columns: 1fr; }
  .card::before { background: rgb(24 10 10 / 0.68); }
  .delivery { grid-template-columns: 1fr; padding-bottom: 0; }
  .delivery > div { padding-bottom: 0; }
  .delivery dl { grid-template-columns: 1fr 1fr; gap: 1.2rem 1.5rem; }
  .grow { height: 60svh; }
  [data-roll] { left: auto; right: 4%; }
}
</style>
