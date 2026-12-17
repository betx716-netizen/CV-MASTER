// Calculs de recadrage de la photo (fonctions pures, testées) : cadre carré fixe, image qui le recouvre toujours.
export const CROP_OUTPUT = 600
export const ZOOM_MIN = 1
export const ZOOM_MAX = 3

export interface CropState {
  imgW: number
  imgH: number
  /** Côté du cadre carré à l'écran, en px. */
  frame: number
  zoom: number
  /** Décalage du centre de l'image par rapport au centre du cadre, en px écran. */
  offsetX: number
  offsetY: number
}

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/** Échelle d'affichage (px écran par px image) : à zoom 1, le petit côté de l'image remplit le cadre. */
export function displayScale(s: Pick<CropState, 'imgW' | 'imgH' | 'frame' | 'zoom'>): number {
  return (s.frame / Math.max(1, Math.min(s.imgW, s.imgH))) * clamp(s.zoom, ZOOM_MIN, ZOOM_MAX)
}

/** Garde l'image entièrement derrière le cadre (jamais de bord vide). */
export function clampOffset(s: CropState): { x: number; y: number } {
  const k = displayScale(s)
  const maxX = Math.max(0, (s.imgW * k - s.frame) / 2)
  const maxY = Math.max(0, (s.imgH * k - s.frame) / 2)
  return { x: clamp(s.offsetX, -maxX, maxX), y: clamp(s.offsetY, -maxY, maxY) }
}

/** Zone carrée de l'image source (en px image) visible dans le cadre. */
export function cropRect(s: CropState): { sx: number; sy: number; size: number } {
  const k = displayScale(s)
  const { x, y } = clampOffset(s)
  const size = s.frame / k
  return { sx: s.imgW / 2 - x / k - size / 2, sy: s.imgH / 2 - y / k - size / 2, size }
}

/** Dessine la zone recadrée en JPEG carré (fond blanc pour les PNG transparents). */
export function renderCrop(source: CanvasImageSource, rect: { sx: number; sy: number; size: number }, out = CROP_OUTPUT, quality = 0.85): string {
  const canvas = document.createElement('canvas')
  canvas.width = out
  canvas.height = out
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, out, out)
  ctx.drawImage(source, rect.sx, rect.sy, rect.size, rect.size, 0, 0, out, out)
  return canvas.toDataURL('image/jpeg', quality)
}
