<script setup>
import { computed, ref, watch, watchEffect } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { FLOWER, add, bloom, calm, cart, fly, gsap, left, loadShop, locale, money, morph, shop, soonest, t, tr } from '../app.js'
import { head } from '../page.js'
import Bouquet from '../components/Bouquet.vue'
import Flower from '../components/Flower.vue'
import Photo from '../components/Photo.vue'
import Qty from '../components/Qty.vue'

const GROUND = { coral: '#f9c9b0', pink: '#f6cdd7', white: '#cfe3d8', red: '#f5c3bb', mix: '#f7e0a0' }
const route = useRoute()
const product = computed(() => shop.products.find((p) => p.slug === route.params.slug))
const others = computed(() => {
  const rest = shop.products.filter((p) => p !== product.value)
  return [...rest.filter((p) => p.color === product.value.color), ...rest.filter((p) => p.color !== product.value.color)].slice(0, 4)
})
const size = ref('normal')
const qty = ref(1)
const done = ref(false)
const title = ref(null)
const price = computed(() => (size.value === 'large' ? product.value.price_large : product.value.price) * qty.value)
const free = computed(() => left(product.value))

watch(() => route.params.slug, () => {
  size.value = 'normal'
  qty.value = 1
  done.value = false
})
watch(size, () => (done.value = false))
watchEffect(() => {
  if (route.name !== 'bouquet' || shop.state === 'loading') return
  const p = product.value
  head({ path: route.path, locale: locale.value, title: `${p ? tr(p, 'name') : t('bouquet.missing')} · ${t('brand')}`, text: p ? tr(p, 'about') : t('seo.description'), site: t('brand'), hidden: !p })
})
watch(title, (el) => el && !calm && bloom(el))
const spin = (el) => !calm && gsap.from(el, { rotation: -200, scale: 0.3, duration: 1.8, ease: 'power3.out' })

function put(e) {
  add(product.value, size.value, qty.value)
  fly(e.currentTarget, product.value)
  qty.value = 1
  done.value = true
}
</script>

<template>
  <section v-if="product" class="one" :style="{ background: GROUND[product.color] }">
    <div class="frame">
      <Photo :key="product.slug" :name="product.slug" eager sizes="(max-width: 860px) 100vw, 50vw" :style="{ viewTransitionName: morph === product.slug ? 'photo' : null, backgroundImage: `url(/photos/${product.slug}-m.webp)` }" />
    </div>
    <div class="side">
      <span :key="product.slug" class="spin"><Flower :name="FLOWER[product.color]" sizes="20vw" @vue:mounted="({ el }) => spin(el)" /></span>
      <h1 :key="product.slug" ref="title">{{ tr(product, 'name') }}</h1>
      <p class="lead">{{ tr(product, 'about') }}</p>
      <div>
        <h2>{{ t('bouquet.has') }}</h2>
        <ul class="has"><li v-for="x in tr(product, 'has').split('|')" :key="x">{{ x }}</li></ul>
      </div>
      <template v-if="product.stock">
        <fieldset>
          <legend class="hidden">{{ t('bouquet.size') }}</legend>
          <label v-for="s in ['normal', 'large']" :key="s" class="pick"><input v-model="size" type="radio" name="size" :value="s" /><span class="num">{{ t(`bouquet.${s}`) }}<br />{{ money(s === 'large' ? product.price_large : product.price) }}</span></label>
        </fieldset>
        <div v-if="free > 0" class="buy">
          <Qty v-model="qty" :max="Math.min(free, 20)" />
          <button class="btn num" type="button" @click="put">{{ t('bouquet.add', { price: money(price) }) }}</button>
        </div>
        <p v-else>{{ t('bouquet.max') }}</p>
        <p class="num" :data-live="t('loading')">{{ t('delivery.price') }}: {{ money(shop.fee) }}. {{ t('delivery.next') }}: {{ soonest || t('delivery.full') }}.</p>
        <p class="state num" aria-live="polite">
          <template v-if="done">{{ t('bouquet.added') }}. <button class="link" type="button" @click="cart.open = true">{{ t('nav.cart') }}</button></template>
          <template v-else-if="free > 0 && free <= 5">{{ t('bouquet.left', { n: free }) }}</template>
        </p>
      </template>
      <p v-else class="lead">{{ t('bouquet.none') }}</p>
    </div>
  </section>
  <section v-if="product" class="more">
    <h2>{{ t('bouquet.other') }}</h2>
    <ul><Bouquet v-for="p in others" :key="p.id" :product="p" /></ul>
  </section>
  <section v-else class="page none">
    <p v-if="shop.state === 'loading'">{{ t('loading') }}</p>
    <template v-else-if="shop.state === 'error'"><p class="lead">{{ t('shopError') }}</p><button class="btn" type="button" @click="loadShop">{{ t('retry') }}</button></template>
    <template v-else><h1>{{ t('bouquet.missing') }}</h1><RouterLink class="btn" :to="{ name: 'home', params: { locale }, hash: '#bouquets' }">{{ t('bouquet.back') }}</RouterLink></template>
  </section>
</template>

<style scoped>
.one { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(1.5rem, 5vw, 5.5rem); min-height: 100svh; padding: 0 var(--edge) 0 0; transition: background-color 0.8s; }
.frame .photo { position: sticky; top: 0; height: 100svh; background-size: cover; background-position: 50% 50%; }
.side { position: relative; display: grid; align-content: center; justify-items: start; gap: 1.6rem; padding: calc(var(--bar) + 2rem) 0 3rem; }
.spin { position: absolute; right: -2vw; top: calc(var(--bar) + 1rem); width: clamp(90px, 12vw, 190px); }
h1 { position: relative; font-size: clamp(2.8rem, 6.2vw, 6rem); padding-top: clamp(3rem, 7vw, 7rem); }
.side .lead { max-width: 38ch; }
.side h2 { margin-bottom: 0.5rem; font-size: 1.15rem; letter-spacing: 0; }
.has { display: grid; gap: 0.1rem; }
fieldset, .buy { display: flex; flex-wrap: wrap; align-items: center; gap: 0.7rem 1rem; }
.side .pick span { padding: 0.6rem 1.5rem; border-radius: 32px; line-height: 1.35; }
.side .pick input:checked + span { border-radius: 12px; }
.state { min-height: 44px; display: flex; align-items: center; gap: 0.4em; font-weight: 600; }
.more { padding: clamp(4rem, 8vw, 7rem) var(--edge); }
.more h2 { margin-bottom: clamp(1.6rem, 3vw, 2.6rem); font-size: clamp(2rem, 4vw, 3.6rem); }
.more ul { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 2rem clamp(0.9rem, 1.6vw, 1.6rem); }
.none { display: grid; align-content: center; justify-items: start; gap: 1.5rem; min-height: 100svh; }
@media (max-width: 860px) {
  .one { grid-template-columns: 1fr; padding: 0; gap: 0; }
  .frame .photo { position: static; height: 66svh; }
  .side { padding: 1.8rem var(--edge) 2.5rem; }
  .spin { right: 4vw; top: -15vw; width: 30vw; }
  h1 { padding-top: 0; }
  .more ul { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
