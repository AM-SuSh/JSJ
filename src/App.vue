<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import DesktopLayout from './components/DesktopLayout.vue'
import MobileApp from './components/MobileApp.vue'

const mq = window.matchMedia('(max-width: 1023px)')
const isMobile = ref(mq.matches)
const onChange = (e) => (isMobile.value = e.matches)
onMounted(() => mq.addEventListener('change', onChange))
onUnmounted(() => mq.removeEventListener('change', onChange))
</script>

<template>
  <DesktopLayout v-if="!isMobile" />
  <MobileApp v-else />
</template>
