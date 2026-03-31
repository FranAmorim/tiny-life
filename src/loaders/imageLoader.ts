import { Assets, type UnresolvedAsset } from 'pixi.js'

// Vite glob — eagerly collect every image URL from src/assets at build time.
// The `?url` suffix gives us the resolved public URL string instead of the raw module.
const imageModules = import.meta.glob<string>(
  '../assets/**/*.{png,jpg,jpeg,gif,webp,svg,avif}',
  { eager: true, query: '?url', import: 'default' },
)

/**
 * Derive a stable alias from the file path.
 * "../assets/Campfire sheet.png"  →  "campfire-sheet"
 */
function toAlias(path: string): string {
  return path
    .replace(/^.*\//, '')          // strip directories
    .replace(/\.[^.]+$/, '')       // strip extension
    .toLowerCase()
    .replace(/\s+/g, '-')          // spaces → hyphens
    .replace(/[^a-z0-9\-_]/g, '') // remove anything else
}

export interface AssetEntry {
  alias: string
  url: string
}

/** All image entries discovered in src/assets (populated at module load time). */
export const assetEntries: AssetEntry[] = Object.entries(imageModules).map(
  ([path, url]) => ({ alias: toAlias(path), url }),
)

let _loaded = false

/**
 * Register every image in src/assets with PixiJS and resolve them all.
 *
 * @param onProgress  Optional 0-1 progress callback.
 * @returns           Map of alias → Texture, plus the raw PixiJS bundle result.
 *
 * @example
 * const { textures } = await loadAllImages()
 * const campfireTexture = textures['campfire-sheet']
 */
export async function loadAllImages(
  onProgress?: (progress: number) => void,
): Promise<{ textures: Record<string, import('pixi.js').Texture> }> {
  if (_loaded) {
    // Already loaded; resolve textures from cache.
    const textures: Record<string, import('pixi.js').Texture> = {}
    for (const { alias } of assetEntries) {
      textures[alias] = Assets.get(alias)
    }
    return { textures }
  }

  // Register all assets as a named bundle.
  const manifest: UnresolvedAsset[] = assetEntries.map(({ alias, url }) => ({
    alias,
    src: url,
  }))

  Assets.addBundle('game-assets', manifest)

  const result = await Assets.loadBundle('game-assets', (p) => {
    onProgress?.(p)
  })

  _loaded = true

  return { textures: result as Record<string, import('pixi.js').Texture> }
}

/**
 * Retrieve a previously loaded texture by alias.
 * Throws if `loadAllImages()` hasn't been called yet.
 */
export function getTexture(alias: string): import('pixi.js').Texture {
  const texture = Assets.get<import('pixi.js').Texture>(alias)
  if (!texture) {
    throw new Error(
      `[imageLoader] Texture "${alias}" not found. Did you call loadAllImages()?`,
    )
  }
  return texture
}
