<script setup>
// A flower cut out of its photo. Always decoration.
defineProps({ name: { type: String, required: true }, sizes: { type: String, default: '30vw' }, lazy: Boolean })
</script>

<template>
  <img class="flower" :src="`/flowers/${name}.webp`" :srcset="`/flowers/${name}-s.webp 480w, /flowers/${name}.webp 1000w`" :sizes="sizes" alt="" :loading="lazy ? 'lazy' : 'eager'" decoding="async" draggable="false" />
</template>
