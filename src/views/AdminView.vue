<script setup>
import { onMounted, reactive, ref } from 'vue'
import { api, day, errorText, loadShop, money, slotText, t, tr } from '../app.js'

const signed = ref(null)
const password = ref('')
const error = ref('')
const saved = ref(0)
const board = reactive({ orders: [], products: [] })

// Any 401 sends the staff back to the password.
async function run(work) {
  error.value = ''
  try {
    await work()
    return true
  } catch (e) {
    if (e.status === 401 && e.message !== 'wrong_password') signed.value = false
    else error.value = errorText(e)
  }
}
const load = () => run(async () => {
  const data = await api('/admin/board')
  Object.assign(board, data, { products: data.products.map((p) => ({ ...p, is_active: !!p.is_active })) })
  signed.value = true
})
const login = () => run(async () => {
  await api('/admin/login', { method: 'POST', body: { password: password.value } })
  password.value = ''
  await load()
})
const logout = () => run(async () => {
  await api('/admin/logout', { method: 'POST', body: {} })
  signed.value = false
})
async function setStatus(o, status) {
  await run(() => api(`/admin/orders/${o.id}`, { method: 'PATCH', body: { status } }))
  const message = error.value
  board.orders = [] // a refused change must put the select back
  await load()
  error.value ||= message
  loadShop()
}
const save = (p) => run(async () => {
  saved.value = 0
  await api(`/admin/products/${p.id}`, { method: 'PATCH', body: { price: p.price, price_large: p.price_large, stock: p.stock, is_active: p.is_active } })
  saved.value = p.id
  loadShop()
})
onMounted(async () => {
  await load()
  signed.value ??= false
})
</script>

<template>
  <section class="page">
    <form v-if="signed === false" class="login" @submit.prevent="login">
      <h1>{{ t('admin.title') }}</h1>
      <label class="field"><span>{{ t('admin.password') }}</span><input v-model="password" class="input" type="password" autocomplete="current-password" required /></label>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button class="btn" type="submit">{{ t('admin.login') }}</button>
    </form>

    <template v-else-if="signed">
      <div class="head"><h1>{{ t('admin.orders') }}</h1><button class="btn btn--quiet" type="button" @click="logout">{{ t('admin.logout') }}</button></div>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-if="!board.orders.length">{{ t('admin.empty') }}</p>
      <ul class="rows">
        <li v-for="o in board.orders" :key="o.id" :class="o.status">
          <div class="num"><strong>{{ day(o.date) }}, {{ slotText(o.slot) }}</strong><span>{{ o.way === 'delivery' ? o.address : t('delivery.pickup') }}</span><span v-if="o.recipient">{{ t('order.for') }}: {{ o.recipient }}</span></div>
          <div class="num"><span v-for="i in o.items" :key="i.slug + i.size">{{ i.qty }} × {{ tr(i, 'name') }}, {{ t(`bouquet.${i.size}`) }}</span><strong>{{ money(o.total) }}</strong></div>
          <div><strong>{{ o.name }}</strong><a class="num" :href="`tel:${o.phone}`">{{ o.phone }}</a><span v-if="o.note">{{ t('order.card') }}: {{ o.note }}</span></div>
          <label><span class="hidden">{{ t('admin.status') }}</span><select class="input" :value="o.status" :disabled="o.status === 'cancelled'" @change="(e) => setStatus(o, e.target.value)"><option v-for="k in ['new', 'making', 'done', 'cancelled']" :key="k" :value="k">{{ t(`admin.statuses.${k}`) }}</option></select></label>
        </li>
      </ul>

      <h2>{{ t('admin.products') }}</h2>
      <form v-for="p in board.products" :key="p.id" class="line" @submit.prevent="save(p)">
        <strong>{{ tr(p, 'name') }}</strong>
        <label v-for="[k, label, min] in [['price', 'price', 1], ['price_large', 'large', 1], ['stock', 'stock', 0]]" :key="k" class="field"><span>{{ t(`admin.${label}`) }}</span><input v-model.number="p[k]" class="input num" type="number" :min="min" max="1000000" step="1" required /></label>
        <label class="check"><input v-model="p.is_active" type="checkbox" />{{ t('admin.active') }}</label>
        <button class="btn" type="submit">{{ t(saved === p.id ? 'admin.saved' : 'admin.save') }}</button>
      </form>
    </template>
  </section>
</template>

<style scoped>
.login { display: grid; gap: 1.2rem; max-width: 420px; }
.head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1.5rem; }
h1 { font-size: clamp(2.2rem, 4vw, 3.2rem); }
h2 { margin: 4rem 0 1.2rem; font-size: 2rem; }
.rows li { display: grid; grid-template-columns: 1.3fr 1.5fr 1.3fr 190px; gap: 0.5rem 1.5rem; align-items: center; padding: 1rem 0; border-top: 1px solid var(--line); }
.rows li > div { display: grid; overflow-wrap: anywhere; }
.rows .cancelled > div { color: var(--soft); text-decoration: line-through; }
.line { display: grid; grid-template-columns: 1.5fr repeat(3, 1fr) auto 170px; align-items: end; gap: 1rem; padding: 1rem 0; border-top: 1px solid var(--line); }
.line > strong, .line .check { align-self: center; }
@media (max-width: 1000px) {
  .rows li { grid-template-columns: 1fr; }
  .line { grid-template-columns: repeat(3, 1fr); }
  .line > strong { grid-column: 1 / -1; }
  .line .check { grid-column: 1 / 3; }
  .line .btn { padding: 0.6rem; }
}
</style>
