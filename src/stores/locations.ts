import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import type {
  LocationDef,
  RouteDef,
  EnemyTemplate,
  LocationSaveData,
} from './types'

// ─── Enemy Definitions ────────────────────────────────────────────────────────

export const ENEMIES: Record<string, EnemyTemplate> = {
  // Green Fields
  slime: {
    id: 'slime', name: 'Green Slime', level: 1,
    hp: 20, attack: 3, defense: 1, speed: 3,
    xpReward: 10, goldMin: 1, goldMax: 5,
    drops: [{ itemId: 'slime-core', name: 'Slime Core', chance: 0.5, quantityMin: 1, quantityMax: 2 }],
  },
  mushroom_sprite: {
    id: 'mushroom_sprite', name: 'Mushroom Sprite', level: 2,
    hp: 25, attack: 4, defense: 2, speed: 4,
    xpReward: 15, goldMin: 2, goldMax: 8,
    drops: [{ itemId: 'mushroom-cap', name: 'Mushroom Cap', chance: 0.6, quantityMin: 1, quantityMax: 3 }],
  },
  wild_boar: {
    id: 'wild_boar', name: 'Wild Boar', level: 3,
    hp: 40, attack: 7, defense: 3, speed: 6,
    xpReward: 22, goldMin: 3, goldMax: 12,
    drops: [{ itemId: 'boar-tusk', name: 'Boar Tusk', chance: 0.4, quantityMin: 1, quantityMax: 1 }],
  },
  slime_king: {
    id: 'slime_king', name: 'Slime King', level: 4,
    hp: 55, attack: 8, defense: 4, speed: 2,
    xpReward: 35, goldMin: 8, goldMax: 20,
    drops: [
      { itemId: 'slime-core', name: 'Slime Core', chance: 0.8, quantityMin: 2, quantityMax: 4 },
      { itemId: 'slime-crown', name: 'Slime Crown', chance: 0.15, quantityMin: 1, quantityMax: 1 },
    ],
  },

  // Dark Forest
  forest_wolf: {
    id: 'forest_wolf', name: 'Forest Wolf', level: 5,
    hp: 65, attack: 13, defense: 5, speed: 8,
    xpReward: 48, goldMin: 8, goldMax: 22,
    drops: [{ itemId: 'wolf-fur', name: 'Wolf Fur', chance: 0.55, quantityMin: 1, quantityMax: 2 }],
  },
  bandit: {
    id: 'bandit', name: 'Bandit', level: 6,
    hp: 58, attack: 15, defense: 5, speed: 7,
    xpReward: 55, goldMin: 18, goldMax: 40,
    drops: [{ itemId: 'bandit-scarf', name: 'Bandit Scarf', chance: 0.3, quantityMin: 1, quantityMax: 1 }],
  },
  giant_spider: {
    id: 'giant_spider', name: 'Giant Spider', level: 7,
    hp: 72, attack: 16, defense: 6, speed: 9,
    xpReward: 65, goldMin: 10, goldMax: 28,
    drops: [{ itemId: 'spider-silk', name: 'Spider Silk', chance: 0.6, quantityMin: 1, quantityMax: 3 }],
  },
  bandit_leader: {
    id: 'bandit_leader', name: 'Bandit Leader', level: 8,
    hp: 95, attack: 20, defense: 9, speed: 6,
    xpReward: 85, goldMin: 28, goldMax: 60,
    drops: [
      { itemId: 'bandit-scarf', name: 'Bandit Scarf', chance: 0.7, quantityMin: 1, quantityMax: 2 },
      { itemId: 'rusty-dagger', name: 'Rusty Dagger', chance: 0.12, quantityMin: 1, quantityMax: 1 },
    ],
  },

  // Coastal Bay
  sand_crab: {
    id: 'sand_crab', name: 'Sand Crab', level: 5,
    hp: 58, attack: 10, defense: 8, speed: 4,
    xpReward: 42, goldMin: 8, goldMax: 18,
    drops: [{ itemId: 'crab-shell', name: 'Crab Shell', chance: 0.6, quantityMin: 1, quantityMax: 2 }],
  },
  pirate_scout: {
    id: 'pirate_scout', name: 'Pirate Scout', level: 6,
    hp: 52, attack: 14, defense: 4, speed: 8,
    xpReward: 50, goldMin: 14, goldMax: 35,
    drops: [{ itemId: 'pirate-coin', name: 'Pirate Coin', chance: 0.45, quantityMin: 1, quantityMax: 3 }],
  },
  reef_shark: {
    id: 'reef_shark', name: 'Reef Shark', level: 7,
    hp: 85, attack: 17, defense: 6, speed: 10,
    xpReward: 70, goldMin: 12, goldMax: 30,
    drops: [{ itemId: 'shark-fin', name: 'Shark Fin', chance: 0.4, quantityMin: 1, quantityMax: 1 }],
  },
  pirate_captain: {
    id: 'pirate_captain', name: 'Pirate Captain', level: 9,
    hp: 110, attack: 22, defense: 8, speed: 7,
    xpReward: 100, goldMin: 40, goldMax: 80,
    drops: [
      { itemId: 'pirate-coin', name: 'Pirate Coin', chance: 0.8, quantityMin: 2, quantityMax: 5 },
      { itemId: 'captains-hat', name: "Captain's Hat", chance: 0.1, quantityMin: 1, quantityMax: 1 },
    ],
  },

  // Iron Mines
  cave_bat: {
    id: 'cave_bat', name: 'Cave Bat', level: 10,
    hp: 82, attack: 21, defense: 8, speed: 12,
    xpReward: 95, goldMin: 15, goldMax: 32,
    drops: [{ itemId: 'bat-wing', name: 'Bat Wing', chance: 0.55, quantityMin: 1, quantityMax: 2 }],
  },
  mine_crawler: {
    id: 'mine_crawler', name: 'Mine Crawler', level: 11,
    hp: 105, attack: 23, defense: 11, speed: 5,
    xpReward: 115, goldMin: 20, goldMax: 45,
    drops: [{ itemId: 'iron-ore', name: 'Iron Ore', chance: 0.7, quantityMin: 1, quantityMax: 3 }],
  },
  deep_troll: {
    id: 'deep_troll', name: 'Deep Troll', level: 12,
    hp: 135, attack: 26, defense: 15, speed: 4,
    xpReward: 145, goldMin: 25, goldMax: 55,
    drops: [{ itemId: 'troll-blood', name: 'Troll Blood', chance: 0.45, quantityMin: 1, quantityMax: 2 }],
  },
  iron_golem: {
    id: 'iron_golem', name: 'Iron Golem', level: 13,
    hp: 160, attack: 30, defense: 20, speed: 2,
    xpReward: 170, goldMin: 35, goldMax: 70,
    drops: [
      { itemId: 'iron-chunk', name: 'Iron Chunk', chance: 0.75, quantityMin: 2, quantityMax: 4 },
      { itemId: 'iron-core', name: 'Iron Core', chance: 0.1, quantityMin: 1, quantityMax: 1 },
    ],
  },

  // Mountain Pass
  mountain_wolf: {
    id: 'mountain_wolf', name: 'Mountain Wolf', level: 12,
    hp: 125, attack: 27, defense: 13, speed: 10,
    xpReward: 135, goldMin: 22, goldMax: 48,
    drops: [{ itemId: 'wolf-fur', name: 'Wolf Fur', chance: 0.6, quantityMin: 1, quantityMax: 2 }],
  },
  rock_elemental: {
    id: 'rock_elemental', name: 'Rock Elemental', level: 13,
    hp: 145, attack: 29, defense: 22, speed: 3,
    xpReward: 155, goldMin: 28, goldMax: 60,
    drops: [{ itemId: 'rock-shard', name: 'Rock Shard', chance: 0.65, quantityMin: 1, quantityMax: 3 }],
  },
  frost_harpy: {
    id: 'frost_harpy', name: 'Frost Harpy', level: 14,
    hp: 115, attack: 34, defense: 10, speed: 14,
    xpReward: 170, goldMin: 32, goldMax: 68,
    drops: [{ itemId: 'harpy-feather', name: 'Harpy Feather', chance: 0.5, quantityMin: 1, quantityMax: 2 }],
  },
  avalanche_troll: {
    id: 'avalanche_troll', name: 'Avalanche Troll', level: 15,
    hp: 185, attack: 36, defense: 24, speed: 3,
    xpReward: 210, goldMin: 42, goldMax: 85,
    drops: [
      { itemId: 'troll-blood', name: 'Troll Blood', chance: 0.5, quantityMin: 1, quantityMax: 3 },
      { itemId: 'giant-club', name: 'Giant Club', chance: 0.08, quantityMin: 1, quantityMax: 1 },
    ],
  },
}

// ─── Route Definitions ────────────────────────────────────────────────────────

export const ROUTES: Record<string, RouteDef> = {
  'brookhaven-greenfields': {
    id: 'brookhaven-greenfields',
    name: 'Green Fields Path',
    fromId: 'brookhaven',
    toId: 'green-fields',
    bidirectional: true, requiredLevel: 1, travelSteps: 3,
    enemyIds: ['slime', 'mushroom_sprite'],
    weatherBonus: 'rain',
  },
  'greenfields-oakwood': {
    id: 'greenfields-oakwood',
    name: 'Meadow Trail',
    fromId: 'green-fields',
    toId: 'oakwood-village',
    bidirectional: true, requiredLevel: 2, travelSteps: 3,
    enemyIds: ['wild_boar', 'slime_king'],
    weatherBonus: 'fog',
  },
  'oakwood-darkforest': {
    id: 'oakwood-darkforest',
    name: 'Dark Forest Trail',
    fromId: 'oakwood-village',
    toId: 'dark-forest',
    bidirectional: true, requiredLevel: 5, travelSteps: 4,
    enemyIds: ['forest_wolf', 'bandit', 'giant_spider'],
    weatherBonus: 'clear',
  },
  'darkforest-stonegate': {
    id: 'darkforest-stonegate',
    name: 'Woodcutter\'s Road',
    fromId: 'dark-forest',
    toId: 'stonegate',
    bidirectional: true, requiredLevel: 7, travelSteps: 4,
    enemyIds: ['bandit', 'bandit_leader', 'giant_spider'],
    weatherBonus: 'rain',
  },
  'oakwood-coastalbay': {
    id: 'oakwood-coastalbay',
    name: 'Coastal Road',
    fromId: 'oakwood-village',
    toId: 'coastal-bay',
    bidirectional: true, requiredLevel: 5, travelSteps: 4,
    enemyIds: ['sand_crab', 'pirate_scout'],
    weatherBonus: 'storm',
  },
  'coastalbay-tidehaven': {
    id: 'coastalbay-tidehaven',
    name: 'Harbour Approach',
    fromId: 'coastal-bay',
    toId: 'tidehaven',
    bidirectional: true, requiredLevel: 7, travelSteps: 4,
    enemyIds: ['pirate_scout', 'reef_shark', 'pirate_captain'],
    weatherBonus: 'clear',
  },
  'stonegate-ironmines': {
    id: 'stonegate-ironmines',
    name: 'Mine Shaft Entrance',
    fromId: 'stonegate',
    toId: 'iron-mines',
    bidirectional: true, requiredLevel: 10, travelSteps: 5,
    enemyIds: ['cave_bat', 'mine_crawler', 'deep_troll'],
    weatherBonus: 'fog',
  },
  'ironmines-deep': {
    id: 'ironmines-deep',
    name: 'Deep Ore Vein',
    fromId: 'iron-mines',
    toId: 'iron-mines-deep',
    bidirectional: true, requiredLevel: 12, travelSteps: 5,
    enemyIds: ['mine_crawler', 'iron_golem', 'deep_troll'],
    weatherBonus: 'fog',
  },
  'tidehaven-mountainpass': {
    id: 'tidehaven-mountainpass',
    name: 'Cliffside Path',
    fromId: 'tidehaven',
    toId: 'mountain-pass',
    bidirectional: true, requiredLevel: 12, travelSteps: 5,
    enemyIds: ['mountain_wolf', 'rock_elemental', 'frost_harpy'],
    weatherBonus: 'clear',
  },
  'mountainpass-skyreach': {
    id: 'mountainpass-skyreach',
    name: 'Summit Road',
    fromId: 'mountain-pass',
    toId: 'skyreach',
    bidirectional: true, requiredLevel: 14, travelSteps: 5,
    enemyIds: ['frost_harpy', 'avalanche_troll', 'rock_elemental'],
    weatherBonus: 'snow',
  },
}

// ─── Location Definitions ─────────────────────────────────────────────────────

export const LOCATIONS: Record<string, LocationDef> = {
  'brookhaven': {
    id: 'brookhaven', name: 'Brookhaven', type: 'town',
    description: 'A peaceful starting village by a babbling brook.',
    backgroundKey: 'town', requiredLevel: 1,
    routeIds: ['brookhaven-greenfields'],
    hasInn: true, hasShop: true, hasHerbalist: true,
  },
  'green-fields': {
    id: 'green-fields', name: 'Green Fields', type: 'field',
    description: 'Rolling meadows teeming with small creatures and wild herbs.',
    backgroundKey: 'grassland', requiredLevel: 1,
    routeIds: ['brookhaven-greenfields', 'greenfields-oakwood'],
    idleSkill: 'herblore',
  },
  'oakwood-village': {
    id: 'oakwood-village', name: 'Oakwood Village', type: 'town',
    description: 'A trade hub at the crossroads of three regions.',
    backgroundKey: 'town', requiredLevel: 3,
    routeIds: ['greenfields-oakwood', 'oakwood-darkforest', 'oakwood-coastalbay'],
    hasInn: true, hasShop: true, hasBlacksmith: true,
  },
  'dark-forest': {
    id: 'dark-forest', name: 'Dark Forest', type: 'forest',
    description: 'Ancient trees block out the sun. Wolves and bandits lurk within.',
    backgroundKey: 'forest', requiredLevel: 5,
    routeIds: ['oakwood-darkforest', 'darkforest-stonegate'],
    idleSkill: 'woodcutting',
  },
  'stonegate': {
    id: 'stonegate', name: 'Stonegate', type: 'town',
    description: 'A hardy mining town carved into the base of the mountains.',
    backgroundKey: 'town', requiredLevel: 8,
    routeIds: ['darkforest-stonegate', 'stonegate-ironmines'],
    hasInn: true, hasShop: true, hasBlacksmith: true, hasHerbalist: true,
  },
  'iron-mines': {
    id: 'iron-mines', name: 'Iron Mines', type: 'cave',
    description: 'Labyrinthine tunnels rich with iron ore and dangerous creatures.',
    backgroundKey: 'cave', requiredLevel: 10,
    routeIds: ['stonegate-ironmines', 'ironmines-deep'],
    idleSkill: 'mining',
  },
  'iron-mines-deep': {
    id: 'iron-mines-deep', name: 'Deep Iron Mines', type: 'dungeon',
    description: 'The lowest levels of the mines. Iron golems patrol without mercy.',
    backgroundKey: 'cave', requiredLevel: 12,
    routeIds: ['ironmines-deep'],
    idleSkill: 'mining',
  },
  'coastal-bay': {
    id: 'coastal-bay', name: 'Coastal Bay', type: 'beach',
    description: 'Sandy shores plagued by pirates and hungry reef sharks.',
    backgroundKey: 'ocean', requiredLevel: 5,
    routeIds: ['oakwood-coastalbay', 'coastalbay-tidehaven'],
    idleSkill: 'fishing',
  },
  'tidehaven': {
    id: 'tidehaven', name: 'Tidehaven', type: 'town',
    description: 'A fishing port where sailors trade tales and herbal remedies.',
    backgroundKey: 'town', requiredLevel: 8,
    routeIds: ['coastalbay-tidehaven', 'tidehaven-mountainpass'],
    hasInn: true, hasShop: true, hasHerbalist: true,
  },
  'mountain-pass': {
    id: 'mountain-pass', name: 'Mountain Pass', type: 'mountain',
    description: 'A treacherous high-altitude trail battered by frost and avalanches.',
    backgroundKey: 'mountain', requiredLevel: 12,
    routeIds: ['tidehaven-mountainpass', 'mountainpass-skyreach'],
    idleSkill: 'agility',
  },
  'skyreach': {
    id: 'skyreach', name: 'Skyreach', type: 'town',
    description: 'A legendary city above the clouds. The end of every adventurer\'s journey — and a new beginning.',
    backgroundKey: 'town', requiredLevel: 15,
    routeIds: ['mountainpass-skyreach'],
    hasInn: true, hasShop: true, hasBlacksmith: true, hasHerbalist: true,
  },
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useLocationStore = defineStore('locations', () => {
  const currentLocationId = ref<string>('brookhaven')
  const unlockedIds = ref<string[]>(['brookhaven'])
  const visitedIds = ref<string[]>([])
  const travellingRouteId = ref<string | null>(null)
  const travelProgress = ref(0)
  const travelDirection = ref<'forward' | 'backward'>('forward')

  // ── Computed ────────────────────────────────────────────────────────────────

  const currentLocation = computed<LocationDef | null>(
    () => LOCATIONS[currentLocationId.value] ?? null,
  )

  const isInTown = computed(
    () => currentLocation.value?.type === 'town',
  )

  const isTravelling = computed(
    () => travellingRouteId.value !== null,
  )

  /** Routes accessible from the current location */
  const availableRoutes = computed<RouteDef[]>(() => {
    const loc = currentLocation.value
    if (!loc) return []
    return loc.routeIds.map((id) => ROUTES[id]).filter(Boolean) as RouteDef[]
  })

  /** Destination location for the given route from the current position */
  function routeDestination(route: RouteDef): LocationDef | null {
    const destId = route.fromId === currentLocationId.value ? route.toId : route.fromId
    return LOCATIONS[destId] ?? null
  }

  const unlockedLocations = computed<LocationDef[]>(
    () => unlockedIds.value.map((id) => LOCATIONS[id]).filter(Boolean) as LocationDef[],
  )

  const activeRoute = computed<RouteDef | null>(
    () => (travellingRouteId.value ? (ROUTES[travellingRouteId.value] ?? null) : null),
  )

  /** Enemies that can spawn on the active travel route */
  const activeEnemies = computed<EnemyTemplate[]>(() => {
    const route = activeRoute.value
    if (!route) return []
    return route.enemyIds.map((id) => ENEMIES[id]).filter(Boolean) as EnemyTemplate[]
  })

  // ── Actions ─────────────────────────────────────────────────────────────────

  /** Begin travelling along a route from the current location */
  function startTravel(routeId: string): boolean {
    const route = ROUTES[routeId]
    if (!route) return false
    if (!route.fromId && !route.toId) return false
    const isForward = route.fromId === currentLocationId.value
    const isBackward = route.toId === currentLocationId.value
    if (!route.bidirectional && isBackward) return false
    if (!isForward && !isBackward) return false

    travellingRouteId.value = routeId
    travelProgress.value = 0
    travelDirection.value = isForward ? 'forward' : 'backward'
    return true
  }

  /**
   * Advance travel progress by `steps` encounter-steps.
   * Returns `{ arrived, locationId }` when the destination is reached.
   */
  function tickTravel(steps: number): { arrived: boolean; locationId?: string } {
    if (!travellingRouteId.value) return { arrived: false }
    const route = ROUTES[travellingRouteId.value]
    if (!route) return { arrived: false }

    travelProgress.value = Math.min(1, travelProgress.value + steps / route.travelSteps)

    if (travelProgress.value >= 1) {
      const destId = travelDirection.value === 'forward' ? route.toId : route.fromId
      currentLocationId.value = destId
      travellingRouteId.value = null
      travelProgress.value = 0
      if (!visitedIds.value.includes(destId)) visitedIds.value.push(destId)
      if (!unlockedIds.value.includes(destId)) unlockedIds.value.push(destId)
      return { arrived: true, locationId: destId }
    }

    return { arrived: false }
  }

  /** Instantly move to a location (inn warp, debug, etc.) */
  function teleportTo(locationId: string): void {
    if (!LOCATIONS[locationId]) return
    currentLocationId.value = locationId
    travellingRouteId.value = null
    travelProgress.value = 0
    if (!visitedIds.value.includes(locationId)) visitedIds.value.push(locationId)
    if (!unlockedIds.value.includes(locationId)) unlockedIds.value.push(locationId)
  }

  function unlock(locationId: string): void {
    if (!unlockedIds.value.includes(locationId)) unlockedIds.value.push(locationId)
  }

  // ── Save system ─────────────────────────────────────────────────────────────

  function reset(): void {
    currentLocationId.value = 'brookhaven'
    unlockedIds.value = ['brookhaven']
    visitedIds.value = []
    travellingRouteId.value = null
    travelProgress.value = 0
    travelDirection.value = 'forward'
  }

  function init(data: LocationSaveData): void {
    currentLocationId.value = data.currentLocationId
    unlockedIds.value = data.unlockedIds
    visitedIds.value = data.visitedIds
    travellingRouteId.value = data.travellingRouteId
    travelProgress.value = data.travelProgress
    travelDirection.value = data.travelDirection ?? 'forward'
  }

  function serialize(): LocationSaveData {
    return {
      currentLocationId: currentLocationId.value,
      unlockedIds: [...unlockedIds.value],
      visitedIds: [...visitedIds.value],
      travellingRouteId: travellingRouteId.value,
      travelProgress: travelProgress.value,
      travelDirection: travelDirection.value,
    }
  }

  function clear(): void {
    reset()
  }

  return {
    // state
    currentLocationId,
    unlockedIds,
    visitedIds,
    travellingRouteId,
    travelProgress,
    travelDirection,
    // computed
    currentLocation,
    isInTown,
    isTravelling,
    availableRoutes,
    activeRoute,
    activeEnemies,
    unlockedLocations,
    // actions
    startTravel,
    tickTravel,
    teleportTo,
    routeDestination,
    unlock,
    // save system
    reset,
    init,
    serialize,
    clear,
  }
})
