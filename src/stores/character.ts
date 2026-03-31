import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { type Player, makeDefaultPlayer, xpForLevel } from './types'

export const useCharacterStore = defineStore('character', () => {
  const player = ref<Player | null>(null)
  const playtimeSeconds = ref(0)
  const createdAt = ref(0)

  const isLoaded = computed(() => player.value !== null)

  // ── Init / lifecycle ──────────────────────────────────────────────────────

  function init(p: Player, playtime: number, created: number): void {
    player.value = { ...p }
    playtimeSeconds.value = playtime
    createdAt.value = created
  }

  function reset(name: string): void {
    player.value = makeDefaultPlayer(name.trim() || 'Hero')
    playtimeSeconds.value = 0
    createdAt.value = Date.now()
  }

  function clear(): void {
    player.value = null
    playtimeSeconds.value = 0
    createdAt.value = 0
  }

  // ── Actions ───────────────────────────────────────────────────────────────

  function gainGold(amount: number): void {
    if (!player.value) return
    player.value.gold = Math.max(0, player.value.gold + amount)
  }

  function setHp(hp: number): void {
    if (!player.value) return
    player.value.hp = Math.max(0, Math.min(hp, player.value.maxHp))
  }

  function setMp(mp: number): void {
    if (!player.value) return
    player.value.mp = Math.max(0, Math.min(mp, player.value.maxMp))
  }

  function tickPlaytime(): void {
    playtimeSeconds.value++
  }

  return {
    // state
    player,
    playtimeSeconds,
    createdAt,
    // computed
    isLoaded,
    // helpers (exposed for convenience in templates)
    xpForLevel,
    // actions
    init,
    reset,
    clear,
    gainGold,
    setHp,
    setMp,
    tickPlaytime,
  }
})
