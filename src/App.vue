<script setup lang="ts">
import { defineAsyncComponent } from 'vue'

const DevTools = import.meta.env.DEV
  ? defineAsyncComponent(() => import('./debug/DevTools.vue'))
  : null
</script>

<template>
  <div class="main">
    <router-view />
    <component :is="DevTools" v-if="DevTools" />
  </div>
</template>

<style lang="scss">
html, body {
  margin: 0;
  padding: 0;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}
</style>
