// Photo du CV : réduite côté navigateur (600 px max) et gardée en JPEG dans le CV (data URL).
export const PHOTO_MAX_SIDE = 600
export const PHOTO_QUALITY = 0.85

/** Taille après réduction pour tenir dans `max` px (jamais d'agrandissement). */
export function fitSize(width: number, height: number, max = PHOTO_MAX_SIDE): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height, 1))
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

/** Lit une image choisie par l'opérateur et la renvoie en data URL JPEG de 600 px maximum. */
export async function readPhoto(file: File): Promise<string> {
  const bmp = await createImageBitmap(file)
  const { width, height } = fitSize(bmp.width, bmp.height)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas')
  ctx.fillStyle = '#fff' // PNG transparent : fond blanc plutôt que noir
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(bmp, 0, 0, width, height)
  bmp.close?.()
  return canvas.toDataURL('image/jpeg', PHOTO_QUALITY)
}
