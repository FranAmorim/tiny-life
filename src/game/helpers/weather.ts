import { Container, Graphics, GraphicsContext, type Application } from 'pixi.js'
import type { WeatherType } from '@/stores/types'

// ─── Particle counts ──────────────────────────────────────────────────────────
const RAIN_COUNT = 220
const SNOW_COUNT = 90

// ─── Types ────────────────────────────────────────────────────────────────────

interface Particle {
  gfx:   Graphics
  vx:    number   // horizontal velocity px/s
  vy:    number   // vertical velocity px/s
  phase: number   // flutter phase (snow only)
  drift: number   // horizontal flutter amplitude (snow only)
}

export interface WeatherData {
  container:        Container
  rainParticles:    Particle[]
  snowParticles:    Particle[]
  fogOverlay:       Graphics
  skyOverlay:       Graphics
  lightningOverlay: Graphics
  rainCtx:          GraphicsContext
  snowCtx:          GraphicsContext
  // mutable runtime state
  lightningTimer:   number
  lightningAlpha:   number
}

// ─── Factory ──────────────────────────────────────────────────────────────────

export function createWeatherLayer(app: Application): WeatherData {
  const { screen } = app
  const w = screen.width
  const h = screen.height

  const container = new Container()

  // ── Sky / ambient darkness overlay ────────────────────────────────────────
  // Sits at the bottom of the weather stack; tints the whole scene.
  const skyOverlay = new Graphics()
  skyOverlay.rect(0, 0, w, h).fill({ color: 0x000010 })
  skyOverlay.alpha = 0
  container.addChild(skyOverlay)

  // ── Shared GraphicsContexts for rain and snow particles ────────────────────
  // One context shared across all instances of the same particle type —
  // this is the PixiJS v8 idiomatic way to avoid redundant GPU uploads.
  const rainCtx = new GraphicsContext()
    .moveTo(0, 0)
    .lineTo(-2, 10)
    .stroke({ color: 0x99ccff, alpha: 0.65, width: 1.5 })

  const snowCtx = new GraphicsContext()
    .circle(0, 0, 3)
    .fill({ color: 0xddeeff, alpha: 0.85 })

  // ── Rain particles ────────────────────────────────────────────────────────
  const rainParticles: Particle[] = []
  for (let i = 0; i < RAIN_COUNT; i++) {
    const gfx = new Graphics(rainCtx)
    gfx.x = Math.random() * w
    gfx.y = Math.random() * h
    gfx.alpha = 0
    container.addChild(gfx)
    rainParticles.push({
      gfx,
      vx: -100 - Math.random() * 60,   // wind drift left
      vy:  500 + Math.random() * 300,
      phase: 0,
      drift: 0,
    })
  }

  // ── Snow particles ────────────────────────────────────────────────────────
  const snowParticles: Particle[] = []
  for (let i = 0; i < SNOW_COUNT; i++) {
    const gfx = new Graphics(snowCtx)
    gfx.x = Math.random() * w
    gfx.y = Math.random() * h
    gfx.alpha = 0
    container.addChild(gfx)
    snowParticles.push({
      gfx,
      vx:   -15 - Math.random() * 15,
      vy:    30 + Math.random() * 50,
      phase: Math.random() * Math.PI * 2,
      drift: 20 + Math.random() * 30,
    })
  }

  // ── Fog overlay ───────────────────────────────────────────────────────────
  const fogOverlay = new Graphics()
  fogOverlay.rect(0, 0, w, h).fill({ color: 0xccccdd })
  fogOverlay.alpha = 0
  container.addChild(fogOverlay)

  // ── Lightning overlay ─────────────────────────────────────────────────────
  // White full-screen flash that fades quickly during storms.
  const lightningOverlay = new Graphics()
  lightningOverlay.rect(0, 0, w, h).fill({ color: 0xffffff })
  lightningOverlay.alpha = 0
  container.addChild(lightningOverlay)

  return {
    container,
    rainParticles,
    snowParticles,
    fogOverlay,
    skyOverlay,
    lightningOverlay,
    rainCtx,
    snowCtx,
    lightningTimer: 4 + Math.random() * 8,
    lightningAlpha: 0,
  }
}

// ─── Update (called every frame) ─────────────────────────────────────────────

/**
 * Advance the weather layer one tick.
 *
 * @param data         WeatherData created by createWeatherLayer
 * @param app          PixiJS Application (for screen dimensions)
 * @param weatherType  Current active WeatherType from the weather store
 * @param intensity    Current intensity 0–1 (lerped during transitions)
 * @param ambientAlpha Darkness overlay alpha from the weather store
 * @param dt           Delta time in seconds
 */
export function updateWeather(
  data: WeatherData,
  app:  Application,
  weatherType:   WeatherType,
  intensity:     number,
  ambientAlpha:  number,
  dt:            number,
): void {
  const { screen } = app
  const w = screen.width
  const h = screen.height
  const {
    rainParticles, snowParticles,
    fogOverlay, skyOverlay, lightningOverlay,
  } = data

  // ── Sky darkness overlay ──────────────────────────────────────────────────
  // Smooth lerp so the transition to night is gradual even on first frame.
  skyOverlay.alpha += (ambientAlpha - skyOverlay.alpha) * Math.min(dt * 1.5, 1)

  // ── Rain ──────────────────────────────────────────────────────────────────
  const rainTarget = (weatherType === 'rain' || weatherType === 'storm')
    ? intensity
    : 0

  for (const p of rainParticles) {
    // Fade in/out
    const targetAlpha = rainTarget > 0.02 ? rainTarget * (0.5 + Math.random() * 0.3) : 0
    p.gfx.alpha += (targetAlpha - p.gfx.alpha) * Math.min(dt * 4, 1)

    if (p.gfx.alpha > 0.01) {
      p.gfx.x += p.vx * dt
      p.gfx.y += p.vy * dt

      // Wrap vertically
      if (p.gfx.y > h + 12) {
        p.gfx.y = -12
        p.gfx.x = Math.random() * w
      }
      // Wrap horizontally
      if (p.gfx.x < -12) p.gfx.x = w + 12
    }
  }

  // ── Snow ──────────────────────────────────────────────────────────────────
  const snowTarget = weatherType === 'snow' ? intensity : 0

  for (const p of snowParticles) {
    const targetAlpha = snowTarget > 0.02 ? snowTarget * (0.6 + Math.random() * 0.3) : 0
    p.gfx.alpha += (targetAlpha - p.gfx.alpha) * Math.min(dt * 2, 1)

    if (p.gfx.alpha > 0.01) {
      p.phase += dt * (1.0 + p.drift * 0.02)
      p.gfx.x += (p.vx + Math.sin(p.phase) * p.drift) * dt
      p.gfx.y += p.vy * dt

      if (p.gfx.y > h + 6) {
        p.gfx.y = -6
        p.gfx.x = Math.random() * w
      }
      if (p.gfx.x < -6) p.gfx.x = w + 6
      if (p.gfx.x > w + 6) p.gfx.x = -6
    }
  }

  // ── Fog overlay ───────────────────────────────────────────────────────────
  const fogTarget = weatherType === 'fog' ? intensity * 0.55 : 0
  fogOverlay.alpha += (fogTarget - fogOverlay.alpha) * Math.min(dt * 1.5, 1)

  // ── Lightning ─────────────────────────────────────────────────────────────
  if (weatherType === 'storm' && intensity > 0.5) {
    data.lightningTimer -= dt
    if (data.lightningTimer <= 0) {
      data.lightningAlpha = 0.55 + Math.random() * 0.2
      data.lightningTimer = 5 + Math.random() * 12   // next strike in 5–17 s
    }
  }

  if (data.lightningAlpha > 0) {
    data.lightningAlpha = Math.max(0, data.lightningAlpha - dt * 5)
    lightningOverlay.alpha = data.lightningAlpha
  } else {
    lightningOverlay.alpha = 0
  }
}

// ─── Resize ───────────────────────────────────────────────────────────────────

export function resizeWeatherLayer(data: WeatherData, w: number, h: number): void {
  // Redraw the full-screen overlay rectangles at the new dimensions.
  data.skyOverlay.clear().rect(0, 0, w, h).fill({ color: 0x000010 })
  data.fogOverlay.clear().rect(0, 0, w, h).fill({ color: 0xccccdd })
  data.lightningOverlay.clear().rect(0, 0, w, h).fill({ color: 0xffffff })
}

// ─── Destroy ─────────────────────────────────────────────────────────────────

export function destroyWeatherLayer(data: WeatherData): void {
  data.rainCtx.destroy()
  data.snowCtx.destroy()
  data.container.destroy({ children: true })
}
