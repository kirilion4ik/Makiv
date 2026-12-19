<script setup>
import { hushed, setMotion, t } from '../app.js'
</script>

<template>
  <button v-if="hushed" class="link wake" type="button" @click="setMotion(true)">{{ t('motion.on') }}</button>
</template>
