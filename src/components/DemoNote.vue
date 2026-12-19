<script setup>
import { t } from '../app.js'

defineEmits(['fill'])
</script>

<template>
  <div class="demo" role="note">
    <p><b>{{ t('demoNote.title') }}</b> {{ t('demoNote.text') }}</p>
    <button class="link" type="button" @click="$emit('fill')">{{ t('demoNote.fill') }}</button>
  </div>
</template>

<style scoped>
.demo { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.2rem 1.6rem; padding: 0.8rem 1.1rem; border: 1.5px dashed currentColor; border-radius: 8px; }
.demo p { flex: 1 1 18rem; }
.demo .link { min-height: 44px; }
</style>
