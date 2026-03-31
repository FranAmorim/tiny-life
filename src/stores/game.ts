// ─── Re-exports for backward compatibility ────────────────────────────────────
// Import directly from the individual stores for new code.

export type {
  SkillId,
  EquipmentSlot,
  ItemType,
  Skill,
  Item,
  PlayerStats,
  Player,
  RouteProgress,
  IdleState,
  SavedGameData,
  SaveSlotMeta,
} from './types'

export { xpForLevel, skillLevelFromXp, ALL_SKILLS } from './types'

export { useCharacterStore } from './character'
export { useSkillsStore } from './skills'
export { useInventoryStore } from './inventory'
export { useIdleStore } from './idle'
export { useSaveStore } from './save'
export { useWeatherStore } from './weather'
export { useLocationStore, LOCATIONS, ROUTES, ENEMIES } from './locations'
export type { LocationDef, RouteDef, EnemyTemplate, LocationSaveData, LocationType, ItemDrop } from './types'

/** @deprecated Use `useSaveStore` directly */
export { useSaveStore as useGameStore } from './save'


