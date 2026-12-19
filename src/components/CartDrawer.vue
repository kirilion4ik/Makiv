<script setup>
import { ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { cart, left, lines, locale, money, remove, shop, soonest, subtotal, t, tr } from '../app.js'
import Flower from './Flower.vue'
import Photo from './Photo.vue'
import Qty from './Qty.vue'

const el = ref(null)
watch(() => cart.open, (open) => (open ? el.value.showModal() : el.value.close()))
</script>

<template>
  <dialog ref="el" class="cart" aria-labelledby="cart-title" @close="cart.open = false" @click.self="cart.open = false">
    <div class="box">
      <header>
        <h2 id="cart-title">{{ t('cart.title') }}</h2>
        <button type="button" :aria-label="t('cart.close')" @click="cart.open = false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg></button>
      </header>
      <template v-if="lines.length">
        <ul>
          <li v-for="{ item, product, price } in lines" :key="item.id + item.size">
            <RouterLink :to="{ name: 'bouquet', params: { locale, slug: product.slug } }" @click="cart.open = false"><Photo :name="product.slug" sizes="90px" /></RouterLink>
            <div>
              <h3>{{ tr(product, 'name') }}</h3>
              <p class="num">{{ t(`bouquet.${item.size}`) }}, {{ money(price) }}</p>
              <p v-if="left(product) < 0" class="error num">{{ t('bouquet.left', { n: product.stock }) }}</p>
              <div class="row"><Qty v-model="item.qty" :max="item.qty + Math.max(0, left(product))" /><button class="link" type="button" :aria-label="t('cart.remove', { name: tr(product, 'name') })" @click="remove(item)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13" /></svg></button></div>
            </div>
          </li>
        </ul>
        <footer>
          <p class="sum num" aria-live="polite"><span>{{ t('cart.goods') }}</span><strong>{{ money(subtotal) }}</strong></p>
          <p class="num">{{ t('cart.ship', { price: money(shop.fee), when: soonest || t('delivery.full') }) }}</p>
          <RouterLink class="btn" :to="{ name: 'checkout', params: { locale } }" @click="cart.open = false">{{ t('cart.checkout') }}</RouterLink>
        </footer>
      </template>
      <div v-else class="empty">
        <Flower name="sun" sizes="300px" lazy />
        <p class="lead">{{ t('cart.empty') }}</p>
        <RouterLink class="btn" :to="{ name: 'home', params: { locale }, hash: '#bouquets' }" @click="cart.open = false">{{ t('cart.go') }}</RouterLink>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.cart { position: fixed; inset: 0 0 0 auto; width: min(480px, 100vw); max-width: none; height: 100dvh; max-height: none; margin: 0; padding: 0; border: 0; background: var(--white); color: var(--ink); translate: 100% 0; transition: translate 0.6s var(--ease), display 0.6s allow-discrete, overlay 0.6s allow-discrete; }
.cart[open] { translate: 0 0; }
@starting-style { .cart[open] { translate: 100% 0; } }
.cart::backdrop { background: rgb(54 10 23 / 0.55); }
.box { display: grid; grid-template-rows: auto 1fr auto; height: 100%; padding: 1.2rem clamp(1.1rem, 4vw, 2rem); }
header { display: flex; align-items: center; justify-content: space-between; padding-bottom: 1rem; }
h2 { font-size: 2.4rem; }
svg { width: 24px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
header button { display: grid; place-items: center; width: 46px; height: 46px; margin-right: -0.6rem; border: 0; border-radius: 50%; background: none; transition: rotate 0.6s var(--ease); }
header button:hover { rotate: 90deg; }
ul { overflow-y: auto; overscroll-behavior: contain; margin: 0 -0.5rem; padding: 0 0.5rem; }
li { display: grid; grid-template-columns: 96px 1fr; gap: 1.1rem; padding: 1rem 0; border-top: 1px solid var(--line); }
li .photo { height: 124px; border-radius: 10px; }
li p { color: var(--soft); }
li p.error { color: var(--error); }
.row { display: flex; align-items: center; justify-content: space-between; margin-top: 0.5rem; }
.row .link { display: grid; place-items: center; width: 46px; }
.row .link:hover { color: var(--poppy); }
footer { padding-top: 1rem; border-top: 1px solid var(--line); }
footer p { color: var(--soft); }
.sum { display: flex; justify-content: space-between; align-items: baseline; color: var(--ink); font-size: 1.2rem; }
.sum strong { font-size: 1.7rem; }
footer .btn { width: 100%; margin-top: 1rem; }
.empty { display: grid; align-content: center; justify-items: center; gap: 1.2rem; text-align: center; }
.empty .flower { width: 62%; }
.empty p { max-width: 20ch; }
</style>
