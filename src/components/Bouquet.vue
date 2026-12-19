<script setup>
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { add, fly, left, locale, money, morph, t, tr } from '../app.js'
import Photo from './Photo.vue'

const props = defineProps({ product: { type: Object, required: true }, wide: Boolean })
const gone = computed(() => left(props.product) < 1)
const size = ref('normal')
const cost = (s) => money(s === 'large' ? props.product.price_large : props.product.price)
function put(e) {
  add(props.product, size.value)
  fly(e.currentTarget, props.product)
}
</script>

<template>
  <li class="bouquet" :class="{ wide }">
    <RouterLink :to="{ name: 'bouquet', params: { locale, slug: product.slug } }">
      <Photo :name="product.slug" :sizes="wide ? '(max-width: 760px) 100vw, 50vw' : '(max-width: 760px) 50vw, 25vw'" :style="{ viewTransitionName: morph === product.slug ? 'photo' : null }" />
      <h3>{{ tr(product, 'name') }}</h3>
    </RouterLink>
    <p v-if="!product.stock">{{ t('list.none') }}</p>
    <p v-else class="cost num">{{ cost(size) }}</p>
    <label v-if="product.stock" class="size"><span class="hidden">{{ t('bouquet.size') }}: {{ tr(product, 'name') }}</span><select v-model="size"><option v-for="s in ['normal', 'large']" :key="s" :value="s">{{ t(`bouquet.${s}`) }}</option></select></label>
    <button v-if="product.stock" type="button" :disabled="gone" :aria-label="`${t('list.add', { name: tr(product, 'name') })}: ${t(`bouquet.${size}`)}, ${cost(size)}`" @click="put"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg></button>
  </li>
</template>

<style scoped>
.bouquet { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: 1fr auto; padding-bottom: 0.4rem; }
.bouquet.wide { grid-column: span 2; }
a { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto; text-decoration: none; }
.photo { height: clamp(250px, 32vw, 560px); border-radius: var(--round); transition: border-radius 0.9s var(--ease); }
.photo :deep(img) { transition: transform 1.2s var(--ease); }
a:hover .photo { border-radius: 50% 50% var(--round) var(--round); }
a:hover .photo :deep(img) { transform: scale(1.06); }
h3 { margin-top: 0.8rem; overflow-wrap: anywhere; }
.cost { font-weight: 700; }
.size { display: block; padding-right: 54px; }
select { width: 100%; min-height: 46px; padding: 0 0.2rem 0 0; border: 0; border-bottom: 1.5px solid var(--line); border-radius: 0; background: none; color: inherit; font: inherit; text-overflow: ellipsis; cursor: pointer; }
p { color: var(--soft); }
button { position: absolute; right: 0; bottom: 0.4rem; display: grid; place-items: center; width: 46px; height: 46px; border: 0; border-radius: 50%; background: var(--white); color: var(--poppy); transition: background-color 0.3s, color 0.3s, rotate 0.6s var(--ease); }
button:hover { background: var(--poppy); color: var(--white); rotate: 90deg; }
button:disabled { background: none; color: #b8a4aa; rotate: none; cursor: default; }
svg { width: 22px; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; }
@media (max-width: 860px) {
  .photo { height: 62vw; }
  h3 { font-size: 1.05rem; }
}
</style>
