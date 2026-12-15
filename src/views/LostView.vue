<script setup>
import { RouterLink } from 'vue-router'
import { locale, t } from '../app.js'
import Flower from '../components/Flower.vue'
</script>

<template>
  <section class="page lost">
    <div>
      <h1>{{ t('lost.title') }}</h1>
      <p class="lead">{{ t('lost.text') }}</p>
      <RouterLink class="btn" :to="{ name: 'home', params: { locale } }">{{ t('lost.home') }}</RouterLink>
    </div>
    <Flower name="orange" sizes="40vw" />
  </section>
</template>

<style scoped>
.lost { display: grid; grid-template-columns: 1.2fr 1fr; align-items: center; min-height: 100svh; padding-bottom: 0; background: var(--sun); }
.lost div { display: grid; justify-items: start; gap: 1.4rem; }
.flower { align-self: end; justify-self: center; max-height: 76svh; object-fit: contain; object-position: 50% 100%; transform-origin: 50% 100%; animation: sway 5s ease-in-out infinite alternate; }
@keyframes sway { from { rotate: -5deg; } to { rotate: 5deg; } }
@media (max-width: 760px) { .lost { grid-template-columns: 1fr; gap: 2rem; } .flower { max-height: 46svh; } }
</style>
