import { Assets, Container, TilingSprite, type Texture } from 'pixi.js'

// Parallax scroll speeds per layer (0 = static, 1 = moves at full world speed)
const SPEEDS = [0.04, 0.08, 0.15, 0.28, 0.5]

// Native resolution of all BG layer images
const NATIVE_W = 1024
const NATIVE_H = 346

export interface ParallaxData {
  sprites: TilingSprite[]
  speeds: number[]
}

export function createParallax(
  container: Container,
  urls: string[],
  screenW: number,
  screenH: number,
): ParallaxData {
  const sprites: TilingSprite[] = urls.map((url, i) => {
    const tex = Assets.get<Texture>(url)
    const tileScale = screenH / NATIVE_H
    const tileW = NATIVE_W * tileScale

    const s = new TilingSprite({
      texture: tex,
      width: screenW + tileW,
      height: screenH,
    })
    s.tileScale.set(tileScale)
    s.x = 0
    s.y = 0
    container.addChild(s)
    return s
  })

  return { sprites, speeds: SPEEDS.slice(0, urls.length) }
}

export function updateParallax(data: ParallaxData, worldX: number): void {
  data.sprites.forEach((s, i) => {
    s.tilePosition.x = -(worldX * (data.speeds[i] ?? 0))
  })
}

export function resizeParallax(
  data: ParallaxData,
  screenW: number,
  screenH: number,
): void {
  data.sprites.forEach((s) => {
    const tileScale = screenH / NATIVE_H
    const tileW = NATIVE_W * tileScale
    s.tileScale.set(tileScale)
    s.width = screenW + tileW
    s.height = screenH
  })
}
