import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import {
  type SkillId,
  type SavedGameData,
  type SaveSlotMeta,
  SAVE_SLOTS,
  STORAGE_KEY,
} from './types'

export type { SaveSlotMeta } from './types'
import { useCharacterStore } from './character'
import { useSkillsStore } from './skills'
import { useInventoryStore } from './inventory'
import { useIdleStore } from './idle'
import { useWeatherStore } from './weather'
import { useLocationStore } from './locations'

export const useSaveStore = defineStore('save', () => {
  const activeSlot = ref<number | null>(null)
  const isPlaying = computed(() => activeSlot.value !== null)

  // ── Save metadata ─────────────────────────────────────────────────────────

  /** Read lightweight metadata for all slots without fully loading the saves */
  function listSaves(): (SaveSlotMeta | null)[] {
    return Array.from({ length: SAVE_SLOTS }, (_, i) => {
      const raw = localStorage.getItem(STORAGE_KEY(i + 1))
      if (!raw) return null
      try {
        const gs: SavedGameData = JSON.parse(raw)
        return {
          slot: i + 1,
          playerName: gs.player.name,
          playerLevel: gs.player.level,
          playtimeSeconds: gs.playtimeSeconds,
          savedAt: gs.savedAt,
          createdAt: gs.createdAt,
        } satisfies SaveSlotMeta
      } catch {
        return null
      }
    })
  }

  // ── Lifecycle ─────────────────────────────────────────────────────────────

  /** Initialise all stores with a fresh game and persist it */
  function newGame(slot: number, playerName: string): void {
    if (slot < 1 || slot > SAVE_SLOTS) throw new Error(`Invalid slot: ${slot}`)
    const character = useCharacterStore()
    const skills = useSkillsStore()
    const inventory = useInventoryStore()
    const idle = useIdleStore()

    character.reset(playerName)
    skills.reset()
    inventory.reset()
    idle.reset()
    useWeatherStore().reset()
    useLocationStore().reset()

    activeSlot.value = slot
    _persist()
  }

  /** Load a save from localStorage, apply offline gains, return success flag */
  function loadGame(slot: number): boolean {
    if (slot < 1 || slot > SAVE_SLOTS) return false
    const raw = localStorage.getItem(STORAGE_KEY(slot))
    if (!raw) return false

    try {
      const gs: SavedGameData = JSON.parse(raw)
      const character = useCharacterStore()
      const skills = useSkillsStore()
      const inventory = useInventoryStore()
      const idle = useIdleStore()

      // Init idle first so computeOfflineGains uses the saved timestamp
      idle.init(gs.idle)
      const now = Date.now()
      const { xpGains, seconds } = idle.computeOfflineGains(now)
      idle.markOnline()

      // Apply offline XP directly to the raw save data before handing to stores
      for (const [id, xp] of Object.entries(xpGains) as [SkillId, number][]) {
        gs.skills[id].xp += xp
        gs.skills[id].level = skills.skillLevelFromXp(gs.skills[id].xp)
      }

      character.init(gs.player, gs.playtimeSeconds, gs.createdAt)
      skills.init(gs.skills)
      inventory.init(gs.inventory, gs.equipment)
      if (gs.weather) useWeatherStore().init(gs.weather)
      else useWeatherStore().reset()
      if (gs.location) useLocationStore().init(gs.location)
      else useLocationStore().reset()

      // Surface offline gains to the UI
      const active = gs.idle.activeSkill
      if (active && xpGains[active]) {
        idle.setGainsPending({ skill: active, xp: xpGains[active]!, seconds })
      } else {
        idle.setGainsPending(null)
      }

      activeSlot.value = slot
      return true
    } catch {
      return false
    }
  }

  /** Manually persist current state to localStorage */
  function saveGame(): boolean {
    if (activeSlot.value === null) return false
    _persist()
    return true
  }

  /** Delete a save slot and reset stores if it was the active slot */
  function deleteSave(slot: number): void {
    if (slot < 1 || slot > SAVE_SLOTS) return
    localStorage.removeItem(STORAGE_KEY(slot))
    if (activeSlot.value === slot) _resetAllStores()
  }

  /** Auto-save and return to the menu */
  function quitToMenu(): void {
    if (activeSlot.value !== null) _persist()
    _resetAllStores()
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  function _persist(): void {
    if (activeSlot.value === null) return
    const character = useCharacterStore()
    const skills = useSkillsStore()
    const inventory = useInventoryStore()
    const idle = useIdleStore()

    if (!character.player) return

    const data: SavedGameData = {
      player: { ...character.player },
      skills: { ...skills.skills },
      inventory: inventory.inventory.map((i) => ({ ...i })),
      equipment: Object.fromEntries(
        Object.entries(inventory.equipment).map(([k, v]) => [k, { ...v }]),
      ) as SavedGameData['equipment'],
      routeProgress: [],
      idle: idle.toSavedState(),
      weather: useWeatherStore().serialize(),
      location: useLocationStore().serialize(),
      playtimeSeconds: character.playtimeSeconds,
      createdAt: character.createdAt,
      savedAt: Date.now(),
    }

    localStorage.setItem(STORAGE_KEY(activeSlot.value), JSON.stringify(data))
  }

  function _resetAllStores(): void {
    useCharacterStore().clear()
    useSkillsStore().reset()
    useInventoryStore().reset()
    useIdleStore().reset()
    useWeatherStore().reset()
    useLocationStore().clear()
    activeSlot.value = null
  }

  return {
    // state
    activeSlot,
    // computed
    isPlaying,
    // actions
    listSaves,
    newGame,
    loadGame,
    saveGame,
    deleteSave,
    quitToMenu,
  }
})
