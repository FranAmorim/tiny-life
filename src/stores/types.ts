// ─── Skill & Equipment identifiers ───────────────────────────────────────────

export type SkillId =
  | 'combat'
  | 'woodcutting'
  | 'mining'
  | 'fishing'
  | 'cooking'
  | 'crafting'
  | 'herblore'
  | 'agility'

export type EquipmentSlot =
  | 'weapon'
  | 'offhand'
  | 'helmet'
  | 'armor'
  | 'boots'
  | 'ring'
  | 'amulet'

export type ItemType = 'weapon' | 'armor' | 'consumable' | 'material' | 'quest'

// ─── Domain interfaces ────────────────────────────────────────────────────────

export interface Skill {
  id: SkillId
  xp: number
  level: number
}

export interface PlayerStats {
  attack: number
  defense: number
  speed: number
  luck: number
}

export interface Item {
  id: string
  name: string
  type: ItemType
  quantity: number
  /** Optional base stats when equipped */
  stats?: Partial<PlayerStats>
}

export interface Player {
  name: string
  level: number
  xp: number
  xpToNextLevel: number
  hp: number
  maxHp: number
  mp: number
  maxMp: number
  gold: number
  stats: PlayerStats
}

export interface RouteProgress {
  routeId: string
  cleared: boolean
  deliveriesCompleted: number
}

export interface IdleState {
  /** Skill currently being trained passively, null if not training */
  activeSkill: SkillId | null
  /** Unix timestamp when the player was last online */
  lastOnlinestamp: number
  /** Resource node ids pending collection */
  pendingResourceIds: string[]
}

// ─── Persistence interfaces ───────────────────────────────────────────────────

// ─── Locations ───────────────────────────────────────────────────────────────

export type LocationType = 'town' | 'field' | 'forest' | 'cave' | 'beach' | 'mountain' | 'dungeon'

export interface ItemDrop {
  itemId: string
  name: string
  /** 0–1 probability */
  chance: number
  quantityMin: number
  quantityMax: number
}

export interface EnemyTemplate {
  id: string
  name: string
  level: number
  hp: number
  attack: number
  defense: number
  speed: number
  xpReward: number
  goldMin: number
  goldMax: number
  drops: ItemDrop[]
}

export interface RouteDef {
  id: string
  name: string
  fromId: string
  toId: string
  /** Allow travel in both directions */
  bidirectional: boolean
  requiredLevel: number
  /** Number of enemy encounters before arriving */
  travelSteps: number
  /** Enemy template ids that can spawn here */
  enemyIds: string[]
  /** Weather type that gives enemies a debuff on this route */
  weatherBonus?: WeatherType
}

export interface LocationDef {
  id: string
  name: string
  type: LocationType
  description: string
  /** Key used by the PixiJS background renderer */
  backgroundKey: string
  requiredLevel: number
  /** Route ids that connect from/to this location */
  routeIds: string[]
  // Town services
  hasInn?: boolean
  hasShop?: boolean
  hasBlacksmith?: boolean
  hasHerbalist?: boolean
  /** Skill passively trained while idle here */
  idleSkill?: SkillId
}

export interface LocationSaveData {
  currentLocationId: string
  unlockedIds: string[]
  visitedIds: string[]
  travellingRouteId: string | null
  travelProgress: number
  travelDirection: 'forward' | 'backward'
}

// ─── Weather ──────────────────────────────────────────────────────────────────

export type WeatherType = 'clear' | 'cloudy' | 'rain' | 'storm' | 'fog' | 'snow'

export interface WeatherSaveData {
  current: WeatherType
  intensity: number
  /** In-game hours (0–24) */
  timeOfDay: number
  /** Real seconds remaining until next auto weather change */
  cycleTimer: number
}

/** Full serialised game data written to localStorage */
export interface SavedGameData {
  player: Player
  skills: Record<SkillId, Skill>
  inventory: Item[]
  equipment: Partial<Record<EquipmentSlot, Item>>
  routeProgress: RouteProgress[]
  idle: IdleState
  weather?: WeatherSaveData
  location?: LocationSaveData
  playtimeSeconds: number
  createdAt: number
  savedAt: number
}

/** Lightweight summary shown on save-slot cards (no full load needed) */
export interface SaveSlotMeta {
  slot: number
  playerName: string
  playerLevel: number
  playtimeSeconds: number
  savedAt: number
  createdAt: number
}

// ─── Constants ────────────────────────────────────────────────────────────────

export const SAVE_SLOTS = 3
export const STORAGE_KEY = (slot: number) => `tiny-life-save-${slot}`

export const ALL_SKILLS: SkillId[] = [
  'combat', 'woodcutting', 'mining', 'fishing',
  'cooking', 'crafting', 'herblore', 'agility',
]

export const IDLE_XP_PER_SECOND: Record<SkillId, number> = {
  combat: 0,       // combat XP comes from routes, not idle
  woodcutting: 2,
  mining: 2,
  fishing: 1.5,
  cooking: 1,
  crafting: 1,
  herblore: 1,
  agility: 1.5,
}

// ─── XP / Level helpers ───────────────────────────────────────────────────────

const XP_TABLE = Array.from({ length: 100 }, (_, i) => Math.floor(100 * Math.pow(1.15, i)))

export function xpForLevel(level: number): number {
  return XP_TABLE[Math.min(level - 1, XP_TABLE.length - 1)] ?? 0
}

export function skillLevelFromXp(xp: number): number {
  let level = 1
  for (let i = 0; i < XP_TABLE.length; i++) {
    if (xp >= (XP_TABLE[i] ?? Infinity)) level = i + 1
    else break
  }
  return Math.min(level, 99)
}

// ─── Default state factories ──────────────────────────────────────────────────

export function makeDefaultPlayer(playerName: string): Player {
  return {
    name: playerName,
    level: 1,
    xp: 0,
    xpToNextLevel: xpForLevel(1),
    hp: 100,
    maxHp: 100,
    mp: 50,
    maxMp: 50,
    gold: 0,
    stats: { attack: 5, defense: 3, speed: 5, luck: 1 },
  }
}

export function makeDefaultSkills(): Record<SkillId, Skill> {
  return Object.fromEntries(
    ALL_SKILLS.map((id) => [id, { id, xp: 0, level: 1 } satisfies Skill]),
  ) as Record<SkillId, Skill>
}
