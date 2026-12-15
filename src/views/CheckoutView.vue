<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { api, cart, day, errorText, lines, loadShop, locale, money, shop, slotText, subtotal, t, tr } from '../app.js'
import Flower from '../components/Flower.vue'
import Photo from '../components/Photo.vue'

const router = useRouter()
const el = ref(null)
const form = reactive({ way: 'delivery', date: '', slot: null, address: '', recipient: '', name: '', phone: '', agree: false })
const fields = ref({})
const error = ref('')
const busy = ref(false)
const free = computed(() => shop.days.find((d) => d.date === form.date)?.slots || [])
const fee = computed(() => (form.way === 'delivery' ? shop.fee : 0))

// Someone else can take the window while the form is open.
watch(() => shop.days, (days) => { form.date ||= days.find((d) => d.slots.length)?.date || '' }, { immediate: true })
watch(free, (s) => { if (!s.includes(form.slot)) form.slot = null })

async function send() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  fields.value = {}
  try {
    const { token } = await api('/orders', { method: 'POST', body: { ...form, note: cart.note, items: lines.value.map((l) => ({ ...l.item })) } })
    cart.items = []
    cart.note = ''
    loadShop()
    await router.push({ name: 'order', params: { locale: locale.value, token } })
  } catch (e) {
    error.value = errorText(e)
    fields.value = e.fields || (e.message === 'slot_gone' ? { slot: 'slot' } : {})
    if (e.status === 409) await loadShop()
    await nextTick()
    const bad = el.value?.querySelector('[aria-invalid=true], [data-bad] input:not(:disabled)')
    bad?.focus()
  }
  busy.value = false
}
</script>

<template>
  <section class="page">
    <h1>{{ t('checkout.title') }}</h1>
    <p v-if="shop.state === 'loading'">{{ t('loading') }}</p>
    <p v-else-if="shop.state === 'error'">{{ t('shopError') }} <button class="link" type="button" @click="loadShop">{{ t('retry') }}</button></p>
    <div v-else-if="!lines.length && !busy" class="empty">
      <Flower name="sun" sizes="300px" />
      <p class="lead">{{ t('cart.empty') }}</p>
      <RouterLink class="btn" :to="{ name: 'home', params: { locale }, hash: '#bouquets' }">{{ t('cart.go') }}</RouterLink>
    </div>
    <form v-else ref="el" novalidate @submit.prevent="send">
      <div class="steps">
        <fieldset>
          <legend>{{ t('checkout.way') }}</legend>
          <div class="picks"><label v-for="w in ['delivery', 'pickup']" :key="w" class="pick"><input v-model="form.way" type="radio" name="way" :value="w" /><span class="num">{{ t(`checkout.${w}`, { price: money(shop.fee) }) }}</span></label></div>
          <p v-if="form.way === 'pickup'">{{ t('checkout.pickupAt', { address: t('foot.address') }) }}</p>
        </fieldset>

        <fieldset>
          <legend>{{ t('checkout.day') }}</legend>
          <div class="picks days"><label v-for="d in shop.days" :key="d.date" class="pick"><input v-model="form.date" type="radio" name="date" :value="d.date" :disabled="!d.slots.length" /><span class="num"><small>{{ day(d.date, { weekday: 'short' }) }}</small>{{ day(d.date, { day: 'numeric', month: 'short' }) }}</span></label></div>
        </fieldset>
        <fieldset :data-bad="fields.slot ? '' : null">
          <legend>{{ t('checkout.slot') }}</legend>
          <div v-if="free.length" class="picks"><label v-for="s in free" :key="s" class="pick"><input v-model="form.slot" type="radio" name="slot" :value="s" /><span class="num">{{ slotText(s) }}</span></label></div>
          <p v-else>{{ t('checkout.noSlots') }}</p>
          <p v-if="fields.slot" class="error">{{ t('fields.slot') }}</p>
        </fieldset>

        <div class="grid">
          <template v-if="form.way === 'delivery'">
            <label class="field wide"><span>{{ t('checkout.address') }}</span><input v-model="form.address" class="input" autocomplete="street-address" maxlength="200" :placeholder="t('checkout.addressHint')" :aria-invalid="!!fields.address" /><span v-if="fields.address" class="error">{{ t('fields.address') }}</span></label>
            <label class="field wide"><span>{{ t('checkout.recipient') }}</span><input v-model="form.recipient" class="input" maxlength="80" /><small>{{ t('checkout.recipientHint') }}</small></label>
          </template>
          <label class="field"><span>{{ t('checkout.name') }}</span><input v-model="form.name" class="input" autocomplete="name" maxlength="80" :aria-invalid="!!fields.name" /><span v-if="fields.name" class="error">{{ t('fields.name') }}</span></label>
          <label class="field"><span>{{ t('checkout.phone') }}</span><input v-model="form.phone" class="input num" type="tel" autocomplete="tel" maxlength="32" placeholder="+380" :aria-invalid="!!fields.phone" /><span v-if="fields.phone" class="error">{{ t('fields.phone') }}</span></label>
          <label class="field wide"><span>{{ t('checkout.note') }}</span><textarea v-model="cart.note" class="input" maxlength="300" /><small>{{ t('checkout.noteHint') }}</small></label>
          <label class="check wide"><input v-model="form.agree" type="checkbox" :aria-invalid="!!fields.agree" /><span>{{ t('checkout.agree') }}<span v-if="fields.agree" class="error"><br />{{ t('fields.agree') }}</span></span></label>
        </div>
      </div>

      <aside>
        <ul>
          <li v-for="{ item, product, price } in lines" :key="item.id + item.size">
            <Photo :name="product.slug" sizes="80px" />
            <div><h3>{{ tr(product, 'name') }}</h3><p class="num">{{ t(`bouquet.${item.size}`) }}, {{ item.qty }} × {{ money(price) }}</p></div>
          </li>
        </ul>
        <button class="link" type="button" @click="cart.open = true">{{ t('nav.cart') }}</button>
        <dl class="num">
          <div v-if="fee"><dt>{{ t('checkout.fee') }}</dt><dd>{{ money(fee) }}</dd></div>
          <div class="total"><dt>{{ t('cart.sum') }}</dt><dd>{{ money(subtotal + fee) }}</dd></div>
        </dl>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button class="btn num" type="submit" :disabled="busy">{{ busy ? t('checkout.sending') : t('checkout.send', { price: money(subtotal + fee) }) }}</button>
        <p>{{ t('checkout.pay') }}</p>
      </aside>
    </form>
  </section>
</template>

<style scoped>
.page { background: var(--rose); min-height: 100svh; }
h1 { margin-bottom: clamp(1.8rem, 4vw, 3.5rem); }
form { display: grid; grid-template-columns: 1fr minmax(320px, 420px); gap: 2rem clamp(2rem, 6vw, 6rem); align-items: start; }
.steps { display: grid; gap: 2.4rem; min-width: 0; }
fieldset { display: grid; gap: 0.8rem; }
legend { margin-bottom: 0.8rem; font-size: 1.35rem; font-weight: 700; }
.picks { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.days { display: grid; grid-template-columns: repeat(7, 1fr); }
.days .pick span { width: 100%; padding: 0.5rem 0.3rem; line-height: 1.25; }
.days small { display: block; font-size: 0.9rem; font-weight: 450; }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.3rem 1.2rem; align-items: start; }
.wide { grid-column: 1 / -1; }
aside { position: sticky; top: calc(var(--bar) + 1rem); display: grid; gap: 1rem; padding: 1.6rem; border-radius: var(--round); background: var(--white); }
aside ul { display: grid; gap: 0.9rem; }
aside li { display: grid; grid-template-columns: 64px 1fr; gap: 0.9rem; align-items: center; }
aside li .photo { height: 78px; border-radius: 8px; }
aside p { color: var(--soft); }
aside p.error { color: var(--error); }
aside .link { justify-self: start; }
dl { display: grid; gap: 0.3rem; padding-top: 0.9rem; border-top: 1px solid var(--line); }
dl div { display: flex; justify-content: space-between; align-items: baseline; }
.total { font-size: 1.2rem; }
.total dd { font-size: 1.8rem; font-weight: 700; }
.empty { display: grid; justify-items: start; gap: 1.2rem; }
.empty .flower { width: min(60vw, 300px); }
@media (max-width: 960px) {
  form { grid-template-columns: minmax(0, 1fr); }
  aside { position: static; }
}
@media (max-width: 620px) {
  .days { grid-template-columns: repeat(4, 1fr); }
  .grid { grid-template-columns: 1fr; }
}
</style>
