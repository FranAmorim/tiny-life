import { AnimatedSprite, Assets, Container, Rectangle, Texture } from 'pixi.js'

// ── Sprite sheet layout ────────────────────────────────────────────────────────
// All Woodcutter sheets share the same frame size: 48×48 px
const FRAME_W = 48
const FRAME_H = 48

// Display scale (48px × 3 = 144px render size)
const SCALE = 3

// ── Physics constants ──────────────────────────────────────────────────────────
const WALK_SPEED = 220    // px / s
const RUN_SPEED  = 400    // px / s
const JUMP_VEL   = -680   // px / s  (negative = up)
const GRAVITY    = 1800   // px / s²

// ── Types ──────────────────────────────────────────────────────────────────────
export type CharacterState = 'idle' | 'walk' | 'run' | 'jump'

export interface CharacterSources {
  idleSrc: string
  walkSrc: string
  runSrc:  string
  jumpSrc: string
}

type AnimMap = Record<CharacterState, AnimatedSprite>

export interface CharacterData {
  container: Container
  anims:     AnimMap
  state:     CharacterState
  velX:      number
  velY:      number
  /** Y coordinate of character feet in screen space */
  charY:     number
  /** Fixed screen-X of the character */
  screenX:   number
  onGround:  boolean
  keys:      Set<string>
  _cleanup:  () => void
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function sliceSheet(src: string, frameCount: number, animSpeed: number): AnimatedSprite {
  const base = Assets.get<Texture>(src)
  const frames = Array.from({ length: frameCount }, (_, i) =>
    new Texture({
      source: base.source,
      frame: new Rectangle(i * FRAME_W, 0, FRAME_W, FRAME_H),
    }),
  )
  const anim = new AnimatedSprite(frames)
  anim.animationSpeed = animSpeed
  anim.loop = true
  // Pivot at bottom-center so feet sit exactly on groundY
  anim.anchor.set(0.5, 1)
  return anim
}

function switchState(data: CharacterData, next: CharacterState): void {
  if (data.state === next) return
  data.anims[data.state].stop()
  data.anims[data.state].visible = false
  data.state = next
  data.anims[next].visible = true
  data.anims[next].play()
}

// ── Public API ─────────────────────────────────────────────────────────────────

export function createCharacter(
  parent: Container,
  sources: CharacterSources,
  screenX: number,
  groundY: number,
): CharacterData {
  const container = new Container()
  container.x = screenX
  container.y = groundY

  const anims: AnimMap = {
    idle: sliceSheet(sources.idleSrc, 4, 0.10),
    walk: sliceSheet(sources.walkSrc, 6, 0.14),
    run:  sliceSheet(sources.runSrc,  6, 0.22),
    jump: sliceSheet(sources.jumpSrc, 6, 0.12),
  }

  for (const anim of Object.values(anims) as AnimatedSprite[]) {
    anim.scale.set(SCALE)
    anim.visible = false
    container.addChild(anim)
  }
  parent.addChild(container)

  // Start in idle
  anims.idle.visible = true
  anims.idle.play()

  // Keyboard input
  const keys = new Set<string>()
  const onKeyDown = (e: KeyboardEvent) => keys.add(e.code)
  const onKeyUp   = (e: KeyboardEvent) => keys.delete(e.code)
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup',   onKeyUp)

  return {
    container,
    anims,
    state: 'idle',
    velX: 0,
    velY: 0,
    charY: groundY,
    screenX,
    onGround: true,
    keys,
    _cleanup: () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup',   onKeyUp)
    },
  }
}

/**
 * Update character physics, input and animation every tick.
 * Returns the world-scroll delta X for this frame (positive = scroll right).
 */
export function updateCharacter(
  data: CharacterData,
  dt: number,
  groundY: number,
): number {
  const { keys } = data

  const left  = keys.has('ArrowLeft')  || keys.has('KeyA')
  const right = keys.has('ArrowRight') || keys.has('KeyD')
  const shift = keys.has('ShiftLeft')  || keys.has('ShiftRight')
  const jump  = keys.has('Space')      || keys.has('ArrowUp') || keys.has('KeyW')

  // ── Horizontal ──────────────────────────────────────────────────────────────
  const speed = shift ? RUN_SPEED : WALK_SPEED
  data.velX = (left && !right) ? -speed : (!left && right) ? speed : 0

  // ── Vertical (gravity + jump) ────────────────────────────────────────────────
  if (jump && data.onGround) {
    data.velY = JUMP_VEL
    data.onGround = false
  }
  if (!data.onGround) {
    data.velY += GRAVITY * dt
  }
  data.charY += data.velY * dt
  if (data.charY >= groundY) {
    data.charY   = groundY
    data.velY    = 0
    data.onGround = true
  }

  // ── Facing direction ─────────────────────────────────────────────────────────
  if (data.velX < 0) data.container.scale.x = -1
  else if (data.velX > 0) data.container.scale.x = 1

  // ── Animation state ──────────────────────────────────────────────────────────
  if (!data.onGround) {
    switchState(data, 'jump')
  } else if (data.velX !== 0) {
    switchState(data, shift ? 'run' : 'walk')
  } else {
    switchState(data, 'idle')
  }

  // ── Apply visual position ────────────────────────────────────────────────────
  data.container.x = data.screenX
  data.container.y = data.charY

  return data.velX * dt
}

export function destroyCharacter(data: CharacterData): void {
  data._cleanup()
}
