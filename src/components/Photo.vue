<script setup>
import { t } from '../app.js'

// Fills the box it is put in.
defineProps({ name: { type: String, required: true }, sizes: { type: String, default: '50vw' }, at: { type: String, default: '50% 50%' }, eager: Boolean })
</script>

<template>
  <span class="photo">
    <picture><source media="(max-width: 860px)" :srcset="`/photos/${name}-m.webp`" /><img
      :src="`/photos/${name}.webp`" :srcset="`/photos/${name}-m.webp 700w, /photos/${name}.webp 1400w`" :sizes="sizes" :alt="t('photos')[name] || ''"
      :loading="eager ? 'eager' : 'lazy'" :fetchpriority="eager ? 'high' : null" decoding="async" :style="{ objectPosition: at }"
    /></picture>
  </span>
</template>

<style scoped>
picture { display: contents; }
.photo { display: block; overflow: hidden; background: #dfe5e9; }
.photo img { width: 100%; height: 100%; object-fit: cover; }
</style>
