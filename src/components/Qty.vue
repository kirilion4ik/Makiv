<script setup>
import { t } from '../app.js'

const n = defineModel({ type: Number, required: true })
defineProps({ max: { type: Number, required: true } })
</script>

<template>
  <div class="qty" role="group" :aria-label="t('bouquet.qty')">
    <button type="button" :aria-label="t('bouquet.less')" :disabled="n <= 1" @click="n--"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg></button>
    <output class="num" aria-live="polite">{{ n }}</output>
    <button type="button" :aria-label="t('bouquet.more')" :disabled="n >= max" @click="n++"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg></button>
  </div>
</template>

<style scoped>
.qty { display: inline-flex; align-items: center; border-radius: 24px; box-shadow: inset 0 0 0 1.5px var(--line); }
.qty button { display: grid; place-items: center; width: 46px; height: 46px; border: 0; border-radius: 50%; background: none; }
.qty button:hover:not(:disabled) { background: var(--ink); color: var(--white); }
.qty button:disabled { color: #b8a4aa; cursor: default; }
.qty svg { width: 20px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
output { min-width: 1.6em; font-weight: 650; text-align: center; }
</style>
