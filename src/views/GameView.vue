<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { initGame, destroyGame } from '@/game/engine'

const wrapper = ref<HTMLDivElement>()

onMounted(async () => {
  if (wrapper.value) await initGame(wrapper.value)
})

onUnmounted(() => {
  destroyGame()
})
</script>

<template>
  <div ref="wrapper" class="game-wrapper" />
</template>

<style scoped>
.game-wrapper {
  width: 100%;
  height: 100%;
  overflow: hidden;
  display: block;
  background: #1a2a3f;
}
</style>
