import { Assets, Container, Rectangle, Texture, TilingSprite } from 'pixi.js'

// Each tile in Floor Tiles1.png is 96×96 px (tileset is 3 cols × 6 rows)
const TILE_SIZE = 96

// Tile row 0, col 0 = top-left grass/dirt tile
const TILE_COL = 0
const TILE_ROW = 0

export interface TilemapData {
  tiling: TilingSprite
}

export function createTilemap(
  container: Container,
  src: string,
  screenW: number,
  screenH: number,
  groundY: number,
): TilemapData {
  const base = Assets.get<Texture>(src)

  // Crop a single tile from the tileset
  const tile = new Texture({
    source: base.source,
    frame: new Rectangle(
      TILE_COL * TILE_SIZE,
      TILE_ROW * TILE_SIZE,
      TILE_SIZE,
      TILE_SIZE,
    ),
  })

  // Width slightly wider than screen so tiles never expose a gap on the right edge
  const tiling = new TilingSprite({
    texture: tile,
    width: screenW + TILE_SIZE * 2,
    height: screenH - groundY + TILE_SIZE,
  })
  tiling.x = 0
  tiling.y = groundY

  container.addChild(tiling)
  return { tiling }
}

export function updateTilemap(data: TilemapData, worldX: number): void {
  data.tiling.tilePosition.x = -(worldX % TILE_SIZE)
}

export function resizeTilemap(
  data: TilemapData,
  screenW: number,
  screenH: number,
  groundY: number,
): void {
  data.tiling.width = screenW + TILE_SIZE * 2
  data.tiling.height = screenH - groundY + TILE_SIZE
  data.tiling.y = groundY
}
