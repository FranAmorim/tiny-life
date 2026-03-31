import { Application, Assets, Container, type Ticker } from 'pixi.js'

import { createParallax, updateParallax, resizeParallax, type ParallaxData } from './helpers/parallax'
import { createTilemap,  updateTilemap,  resizeTilemap,  type TilemapData  } from './helpers/tilemap'
import {
  createCharacter,
  updateCharacter,
  destroyCharacter,
  type CharacterData,
} from './helpers/character'
import {
  createWeatherLayer,
  updateWeather,
  resizeWeatherLayer,
  destroyWeatherLayer,
  type WeatherData,
} from './helpers/weather'
import { useWeatherStore } from '@/stores/weather'

// ── Asset imports (Vite resolves these to hashed URL strings at build time) ───
import bgL1 from '@/assets/Normal BG/GandalfHardcore Background layers_layer 1.png'
import bgL2 from '@/assets/Normal BG/GandalfHardcore Background layers_layer 2.png'
import bgL3 from '@/assets/Normal BG/GandalfHardcore Background layers_layer 3.png'
import bgL4 from '@/assets/Normal BG/GandalfHardcore Background layers_layer 4.png'
import bgL5 from '@/assets/Normal BG/GandalfHardcore Background layers_layer 5.png'
import floorSrc from '@/assets/Floor Tiles1.png'
import idleSrc  from '@/assets/Woodcutter_idle.png'
import walkSrc  from '@/assets/Woodcutter_walk.png'
import runSrc   from '@/assets/Woodcutter_run.png'
import jumpSrc  from '@/assets/Woodcutter_jump.png'

const BG_URLS = [bgL1, bgL2, bgL3, bgL4, bgL5]

/** Height of the floor tile strip at the bottom of the screen (one 96 px tile) */
const FLOOR_HEIGHT = 96

// ── Module-level state ────────────────────────────────────────────────────────
let app:          Application    | null = null
let charData:     CharacterData  | null = null
let parallaxData: ParallaxData   | null = null
let tilemapData:  TilemapData    | null = null
let weatherData:  WeatherData    | null = null
let resizeObs:    ResizeObserver | null = null

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Boot the PixiJS renderer inside `wrapper`.
 * The canvas is appended as a child; the wrapper must have explicit dimensions.
 */
export async function initGame(wrapper: HTMLElement): Promise<void> {
  app = new Application()

  await app.init({
    resizeTo:   wrapper,
    background: 0x1a2a3f,   // fallback sky colour (visible before BG layers load)
    antialias:  false,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
  })

  wrapper.appendChild(app.canvas as HTMLCanvasElement)

  // Load all assets in one batch
  await Assets.load([...BG_URLS, floorSrc, idleSrc, walkSrc, runSrc, jumpSrc])

  const { stage, screen, ticker } = app

  // ── Layer order: background → ground → character ──────────────────────────
  const bgContainer    = new Container()
  const groundContainer = new Container()
  const charContainer  = new Container()
  stage.addChild(bgContainer, groundContainer, charContainer)

  const groundY = screen.height - FLOOR_HEIGHT

  parallaxData = createParallax(bgContainer,    BG_URLS,  screen.width, screen.height)
  tilemapData  = createTilemap(groundContainer, floorSrc, screen.width, screen.height, groundY)
  charData     = createCharacter(charContainer, { idleSrc, walkSrc, runSrc, jumpSrc }, screen.width * 0.3, groundY)

  // Weather layer sits above everything (BG → ground → character → weather)
  const weatherContainer = new Container()
  stage.addChild(weatherContainer)
  weatherData = createWeatherLayer(app)
  weatherContainer.addChild(weatherData.container)

  let worldX = 0

  // ── Resize handling ───────────────────────────────────────────────────────
  resizeObs = new ResizeObserver(() => {
    if (!app) return
    const w  = app.screen.width
    const h  = app.screen.height
    const gY = h - FLOOR_HEIGHT

    if (parallaxData) resizeParallax(parallaxData, w, h)
    if (tilemapData)  resizeTilemap(tilemapData, w, h, gY)
    if (weatherData)  resizeWeatherLayer(weatherData, w, h)
    if (charData) {
      charData.screenX = w * 0.3
      // Re-clamp Y so character doesn't fall through resized floor
      charData.charY = Math.min(charData.charY, gY)
    }
  })
  resizeObs.observe(wrapper)

  // ── Game tick ─────────────────────────────────────────────────────────────
  ticker.add((t: Ticker) => {
    if (!app || !charData || !parallaxData || !tilemapData || !weatherData) return

    // Cap delta at 50 ms to avoid physics tunnelling after tab switch
    const dt = Math.min(t.deltaMS / 1000, 0.05)
    const gY = app.screen.height - FLOOR_HEIGHT

    const dx = updateCharacter(charData, dt, gY)
    worldX = Math.max(0, worldX + dx)

    updateParallax(parallaxData, worldX)
    updateTilemap(tilemapData, worldX)

    // Tick weather store and sync the visual layer
    const weather = useWeatherStore()
    weather.tick(dt)
    updateWeather(weatherData, app, weather.current, weather.intensity, weather.ambientAlpha, dt)
  })
}

/** Tear down the PixiJS application and clean up all resources. */
export function destroyGame(): void {
  resizeObs?.disconnect()
  resizeObs = null

  if (charData) {
    destroyCharacter(charData)
    charData = null
  }

  if (weatherData) {
    destroyWeatherLayer(weatherData)
    weatherData = null
  }

  parallaxData = null
  tilemapData  = null

  if (app) {
    app.destroy(true, { children: true })
    app = null
  }
}
