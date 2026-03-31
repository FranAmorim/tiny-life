import { ref } from 'vue'
import { defineStore } from 'pinia'
import {
  type SkillId,
  type Skill,
  ALL_SKILLS,
  makeDefaultSkills,
  skillLevelFromXp,
  xpForLevel,
} from './types'

export const useSkillsStore = defineStore('skills', () => {
  const skills = ref<Record<SkillId, Skill>>(makeDefaultSkills())

  // ── Init / lifecycle ──────────────────────────────────────────────────────

  function init(data: Record<SkillId, Skill>): void {
    skills.value = { ...data }
  }

  function reset(): void {
    skills.value = makeDefaultSkills()
  }

  // ── Queries ───────────────────────────────────────────────────────────────

  function getLevel(id: SkillId): number {
    return skills.value[id]?.level ?? 1
  }

  function getXp(id: SkillId): number {
    return skills.value[id]?.xp ?? 0
  }

  function getXpToNextLevel(id: SkillId): number {
    const s = skills.value[id]
    if (!s) return 0
    return Math.max(0, xpForLevel(s.level + 1) - s.xp)
  }

  // ── Actions ───────────────────────────────────────────────────────────────

  /** Award XP to a skill — handles level-up automatically */
  function gainXp(id: SkillId, xp: number): void {
    const s = skills.value[id]
    s.xp += xp
    s.level = skillLevelFromXp(s.xp)
  }

  /** Bulk-apply gains (used by idle/offline calculation) */
  function applyXpGains(gains: Partial<Record<SkillId, number>>): void {
    for (const [id, xp] of Object.entries(gains) as [SkillId, number][]) {
      if (xp > 0) gainXp(id, xp)
    }
  }

  return {
    // state
    skills,
    ALL_SKILLS,
    // helpers
    skillLevelFromXp,
    // queries
    getLevel,
    getXp,
    getXpToNextLevel,
    // actions
    init,
    reset,
    gainXp,
    applyXpGains,
  }
})
