import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import type { WeatherSaveData, WeatherType } from './types'

// ─── Constants ────────────────────────────────────────────────────────────────

/** Real seconds per in-game hour → full day cycle ≈ 12 real minutes */
const REAL_SEC_PER_GAME_HOUR = 30

/** Duration of a smooth weather transition (real seconds) */
const TRANSITION_DURATION = 8

/** Range for automatic weather cycle timer (real seconds) */
const CYCLE_MIN = 60
const CYCLE_MAX = 180

/** Weighted Markov-style transition table: current → possible next states */
const TRANSITIONS: Record<WeatherType, WeatherType[]> = {
  clear:  ['clear', 'clear', 'cloudy', 'cloudy', 'fog'],
  cloudy: ['cloudy', 'clear', 'rain', 'rain', 'fog', 'snow'],
  rain:   ['rain', 'storm', 'cloudy', 'clear'],
  storm:  ['rain', 'rain', 'cloudy'],
  fog:    ['fog', 'clear', 'cloudy'],
  snow:   ['snow', 'cloudy', 'clear', 'fog'],
}

/** Gameplay speed multiplier per weather type */
const SPEED_MOD: Record<WeatherType, number> = {
  clear: 1.0, cloudy: 1.0, rain: 0.85, storm: 0.75, fog: 0.9, snow: 0.8,
}

/** Skill XP multiplier per weather type */
const XP_MOD: Record<WeatherType, number> = {
  clear: 1.1, cloudy: 1.0, rain: 1.0, storm: 0.9, fog: 1.0, snow: 1.05,
}

/** Visibility multiplier per weather type (1 = full, 0 = blind) */
const VISIBILITY_MOD: Record<WeatherType, number> = {
  clear: 1.0, cloudy: 0.9, rain: 0.75, storm: 0.6, fog: 0.45, snow: 0.7,
}

/** Extra ambient overlay darkness from weather (added on top of time-of-day) */
const WEATHER_DARKNESS: Record<WeatherType, number> = {
  clear: 0, cloudy: 0.05, rain: 0.12, storm: 0.25, fog: 0.08, snow: 0.05,
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useWeatherStore = defineStore('weather', () => {
  // ── Reactive state ────────────────────────────────────────────────────────

  /** Currently active weather */
  const current = ref<WeatherType>('clear')
  /** Effective intensity of `current` (0–1, lerps during transitions) */
  const intensity = ref(1.0)
  /** Pending next weather (non-null while transition is in progress) */
  const next = ref<WeatherType | null>(null)
  /** Transition progress 0–1 */
  const transitionT = ref(0)
  /** In-game hours (0–24, advances continuously) */
  const timeOfDay = ref(8.0)
  /** Real seconds remaining until the next automatic weather change */
  const cycleTimer = ref(_randomCycle())

  // ── Computed ──────────────────────────────────────────────────────────────

  const isNight = computed(() => timeOfDay.value < 5.5 || timeOfDay.value > 20.5)
  const isDusk  = computed(() => timeOfDay.value >= 17.5 && timeOfDay.value <= 21.0)
  const isDawn  = computed(() => timeOfDay.value >= 5.0  && timeOfDay.value <= 8.0)

  const speedMod      = computed(() => SPEED_MOD[current.value])
  const xpMod         = computed(() => XP_MOD[current.value])
  const visibilityMod = computed(() => VISIBILITY_MOD[current.value])

  /** 0x hex sky background tint driven by time-of-day and active weather */
  const skyTint = computed((): number => {
    if (isNight.value) return 0x05050f
    if (isDusk.value)  return 0x1e0e06
    if (isDawn.value)  return 0x101525
    switch (current.value) {
      case 'storm': return 0x101018
      case 'rain':  return 0x182030
      case 'fog':   return 0x202030
      case 'snow':  return 0x222c38
      default:      return 0x1a2a3f
    }
  })

  /**
   * Overall darkness overlay alpha (0 = bright day, 0.85 = deepest night).
   * Driven by a smooth sinusoidal day/night curve plus weather bonus.
   */
  const ambientAlpha = computed((): number => {
    const t = timeOfDay.value
    let base: number

    if (t < 5)      base = 0.72                            // deep night
    else if (t < 8) base = 0.72 - ((t - 5) / 3) * 0.72   // dawn brightening
    else if (t < 17) base = 0                              // full day
    else if (t < 21) base = ((t - 17) / 4) * 0.72         // dusk darkening
    else             base = 0.72                           // night

    return Math.min(base + WEATHER_DARKNESS[current.value], 0.85)
  })

  /** Human-readable time string e.g. "14:35" */
  const timeString = computed((): string => {
    const h = Math.floor(timeOfDay.value)
    const m = Math.floor((timeOfDay.value - h) * 60)
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  })

  // ── Internal helpers ──────────────────────────────────────────────────────

  function _randomCycle(): number {
    return CYCLE_MIN + Math.random() * (CYCLE_MAX - CYCLE_MIN)
  }

  function _pickNext(from: WeatherType): WeatherType {
    const pool = TRANSITIONS[from]
    return pool[Math.floor(Math.random() * pool.length)]!
  }

  // ── Tick — called every frame from the PixiJS engine ─────────────────────

  function tick(dt: number): void {
    // Advance in-game time
    timeOfDay.value = (timeOfDay.value + dt / REAL_SEC_PER_GAME_HOUR) % 24

    // Handle active weather transition
    if (next.value !== null) {
      transitionT.value = Math.min(transitionT.value + dt / TRANSITION_DURATION, 1)
      intensity.value   = transitionT.value

      if (transitionT.value >= 1) {
        current.value     = next.value
        next.value        = null
        transitionT.value = 0
        intensity.value   = 1
        cycleTimer.value  = _randomCycle()
      }
      return
    }

    // Count down to next automatic weather change
    cycleTimer.value -= dt
    if (cycleTimer.value <= 0) {
      const chosen = _pickNext(current.value)
      if (chosen !== current.value) {
        next.value        = chosen
        transitionT.value = 0
        intensity.value   = 0
      } else {
        cycleTimer.value = _randomCycle()
      }
    }
  }

  // ── Manual control (quests / route events) ────────────────────────────────

  /**
   * Force a specific weather.
   * @param type    Target weather type
   * @param instant Skip the transition (snap immediately)
   */
  function setWeather(type: WeatherType, instant = false): void {
    if (instant) {
      current.value     = type
      next.value        = null
      intensity.value   = 1
      transitionT.value = 0
      cycleTimer.value  = _randomCycle()
    } else {
      next.value        = type
      transitionT.value = 0
      intensity.value   = 0
    }
  }

  /** Jump to a specific time of day (0–24) */
  function setTimeOfDay(hours: number): void {
    timeOfDay.value = ((hours % 24) + 24) % 24
  }

  // ── Persistence ───────────────────────────────────────────────────────────

  function serialize(): WeatherSaveData {
    return {
      current:   current.value,
      intensity: intensity.value,
      timeOfDay: timeOfDay.value,
      cycleTimer: cycleTimer.value,
    }
  }

  function init(data: WeatherSaveData): void {
    current.value     = data.current
    intensity.value   = data.intensity
    timeOfDay.value   = data.timeOfDay
    cycleTimer.value  = data.cycleTimer
    next.value        = null
    transitionT.value = 0
  }

  function reset(): void {
    current.value     = 'clear'
    intensity.value   = 1
    timeOfDay.value   = 8
    cycleTimer.value  = _randomCycle()
    next.value        = null
    transitionT.value = 0
  }

  // ── Public API ────────────────────────────────────────────────────────────

  return {
    // state
    current, intensity, next, transitionT, timeOfDay, cycleTimer,
    // computed
    isNight, isDusk, isDawn,
    speedMod, xpMod, visibilityMod,
    skyTint, ambientAlpha, timeString,
    // actions
    tick, setWeather, setTimeOfDay,
    // persistence
    serialize, init, reset,
  }
})
