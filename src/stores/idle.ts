import { ref } from 'vue'
import { defineStore } from 'pinia'
import { type SkillId, type IdleState, IDLE_XP_PER_SECOND } from './types'

export interface IdleGainResult {
  skill: SkillId
  xp: number
  /** Offline seconds that were processed (capped at 8 h) */
  seconds: number
}

export const useIdleStore = defineStore('idle', () => {
  const activeSkill = ref<SkillId | null>(null)
  const lastOnlinestamp = ref(Date.now())
  const pendingResourceIds = ref<string[]>([])
  /** Non-null while the "offline gains" notification should be shown */
  const gainsPending = ref<IdleGainResult | null>(null)

  // ── Init / lifecycle ──────────────────────────────────────────────────────

  function init(data: IdleState): void {
    activeSkill.value = data.activeSkill
    lastOnlinestamp.value = data.lastOnlinestamp
    pendingResourceIds.value = [...data.pendingResourceIds]
  }

  function reset(): void {
    activeSkill.value = null
    lastOnlinestamp.value = Date.now()
    pendingResourceIds.value = []
    gainsPending.value = null
  }

  // ── Offline gain calculation ───────────────────────────────────────────────

  /**
   * Calculate XP earned while the player was offline.
   * Returns per-skill XP gains and elapsed seconds (capped at 8 h).
   * Does NOT mutate skills — call `useSkillsStore().applyXpGains()` after.
   */
  function computeOfflineGains(nowMs: number): {
    xpGains: Partial<Record<SkillId, number>>
    seconds: number
  } {
    const elapsed = Math.min(
      (nowMs - lastOnlinestamp.value) / 1000,
      8 * 60 * 60,
    )
    const xpGains: Partial<Record<SkillId, number>> = {}
    const skill = activeSkill.value
    if (skill && skill !== 'combat' && elapsed > 0) {
      const xp = Math.floor(IDLE_XP_PER_SECOND[skill] * elapsed)
      if (xp > 0) xpGains[skill] = xp
    }
    return { xpGains, seconds: Math.floor(elapsed) }
  }

  // ── Actions ───────────────────────────────────────────────────────────────

  /** Switch the passively-trained skill (null = stop training) */
  function setSkill(skill: SkillId | null): void {
    activeSkill.value = skill
  }

  /** Stamp the current time as "last online" (call after loading a save) */
  function markOnline(): void {
    lastOnlinestamp.value = Date.now()
  }

  function setGainsPending(result: IdleGainResult | null): void {
    gainsPending.value = result
  }

  function dismissGains(): void {
    gainsPending.value = null
  }

  // ── Serialisation ─────────────────────────────────────────────────────────

  function toSavedState(): IdleState {
    return {
      activeSkill: activeSkill.value,
      lastOnlinestamp: lastOnlinestamp.value,
      pendingResourceIds: [...pendingResourceIds.value],
    }
  }

  return {
    // state
    activeSkill,
    lastOnlinestamp,
    pendingResourceIds,
    gainsPending,
    // actions
    init,
    reset,
    setSkill,
    markOnline,
    computeOfflineGains,
    setGainsPending,
    dismissGains,
    toSavedState,
  }
})
