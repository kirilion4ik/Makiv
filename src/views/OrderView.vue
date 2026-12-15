<script setup>
import { nextTick, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { api, bloom, calm, day, errorText, gsap, loadShop, locale, money, slotText, t, tr } from '../app.js'
import Flower from '../components/Flower.vue'
import Photo from '../components/Photo.vue'

const route = useRoute()
const order = ref(null)
const error = ref('')
const asking = ref(false)
const busy = ref(false)
const root = ref(null)

async function load() {
  error.value = ''
  try {
    order.value = await api(`/orders/${route.params.token}`)
  } catch (e) {
    error.value = e.status === 404 ? t('order.missing') : errorText(e)
  }
}
async function cancel() {
  busy.value = true
  let failed = ''
  try {
    await api(`/orders/${route.params.token}/cancel`, { method: 'POST', body: {} })
    loadShop()
  } catch (e) {
    failed = errorText(e)
  }
  await load()
  error.value ||= failed
  asking.value = busy.value = false
}
onMounted(async () => {
  await load()
  await nextTick()
  if (calm || !order.value || !root.value) return
  bloom(root.value.querySelector('h1'), { duration: 2.2 })
  gsap.from(root.value.querySelectorAll('.bunch .flower'), { scale: 0, rotation: (i) => (i % 2 ? 200 : -200), duration: 2, ease: 'power3.out', stagger: 0.12 })
})
</script>

<template>
  <section ref="root" class="page order" :class="order?.status">
    <template v-if="order">
      <div class="bunch" aria-hidden="true"><Flower v-for="f in ['peach', 'anemone', 'white', 'dahlia', 'ranun']" :key="f" :name="f" sizes="24vw" /></div>
      <div class="box">
        <h1>{{ t(`order.${order.status}`) }}</h1>
        <p v-if="order.status === 'new' || order.status === 'making'" class="when num">{{ t(`order.${order.way}`, { date: day(order.date, { weekday: 'long', day: 'numeric', month: 'long' }), slot: slotText(order.slot) }) }}</p>
        <dl>
          <div v-if="order.recipient"><dt>{{ t('order.for') }}</dt><dd>{{ order.recipient }}</dd></div>
          <div><dt>{{ t(order.way === 'delivery' ? 'order.where' : 'order.from') }}</dt><dd>{{ order.address || t('foot.address') }}</dd></div>
          <div v-if="order.note"><dt>{{ t('order.card') }}</dt><dd class="note">{{ order.note }}</dd></div>
        </dl>
        <h2>{{ t('order.what') }}</h2>
        <ul class="num">
          <li v-for="i in order.items" :key="i.slug + i.size"><Photo :name="i.slug" sizes="80px" /><span>{{ tr(i, 'name') }}<br />{{ t(`bouquet.${i.size}`) }}, {{ i.qty }} × {{ money(i.price) }}</span></li>
        </ul>
        <p class="total num">{{ t('order.total') }}: <strong>{{ money(order.total) }}</strong></p>
        <p v-if="order.status === 'new'">{{ t('order.keep') }}</p>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <div v-if="order.can_cancel" class="act">
          <button v-if="!asking" class="btn btn--quiet" type="button" @click="asking = true">{{ t('order.cancel') }}</button>
          <template v-else>
            <p>{{ t('order.sure') }}</p>
            <button class="btn" type="button" @click="asking = false">{{ t('order.no') }}</button>
            <button class="btn btn--quiet" type="button" :disabled="busy" @click="cancel">{{ t('order.yes') }}</button>
          </template>
        </div>
        <RouterLink v-else class="btn" :to="{ name: 'home', params: { locale }, hash: '#bouquets' }">{{ t('order.again') }}</RouterLink>
      </div>
    </template>
    <div v-else-if="error" class="box"><p class="when" role="alert">{{ error }}</p><button class="btn" type="button" @click="load">{{ t('retry') }}</button></div>
    <p v-else>{{ t('loading') }}</p>
  </section>
</template>

<style scoped>
.order { position: relative; min-height: 100svh; overflow: hidden; background: var(--sun); }
.cancelled { background: #d9dfe3; }
.box { position: relative; display: grid; justify-items: start; gap: 1.3rem; max-width: min(46rem, 56vw); }
.when { font-size: clamp(1.4rem, 2.4vw, 2rem); font-weight: 650; line-height: 1.25; }
dl { display: grid; gap: 0.8rem; }
dt { font-weight: 600; }
dd { overflow-wrap: anywhere; }
.note { font-style: oblique 12deg; white-space: pre-line; }
h2 { margin-top: 0.8rem; font-size: 1.5rem; letter-spacing: 0; }
ul { display: grid; gap: 0.8rem; }
li { display: grid; grid-template-columns: 64px 1fr; gap: 1rem; align-items: center; }
li .photo { height: 78px; border-radius: 8px; }
.total { font-size: 1.2rem; }
.act { display: flex; flex-wrap: wrap; align-items: center; gap: 0.8rem 1rem; }
.act p { width: 100%; font-size: 1.2rem; font-weight: 600; }
.bunch { position: absolute; right: -6vw; top: 50%; width: 46vw; height: 46vw; translate: 0 -50%; }
.bunch .flower { position: absolute; width: 46%; height: 46%; object-fit: contain; }
.bunch .flower:nth-child(1) { left: 26%; top: 24%; width: 58%; height: 58%; }
.bunch .flower:nth-child(2) { left: 2%; top: 8%; }
.bunch .flower:nth-child(3) { left: 46%; top: -8%; }
.bunch .flower:nth-child(4) { left: 4%; top: 58%; width: 38%; height: 38%; }
.bunch .flower:nth-child(5) { left: 58%; top: 62%; }
.cancelled .bunch { filter: grayscale(1) opacity(0.45); }
@media (max-width: 860px) {
  .box { max-width: none; }
  .bunch { position: relative; right: auto; top: auto; translate: none; width: 80vw; height: 72vw; margin: 0 auto 1rem; }
}
</style>
