// Photo d'un CV papier : réduite côté navigateur avant envoi (rapide sur une connexion lente).
export const MAX_SIDE = 1600
export const JPEG_QUALITY = 0.8

export type PreparedImage = { image: string; mimeType: 'image/jpeg' }

/** Réduit l'image à 1600 px max (grand côté), JPEG ~0,8, et renvoie le base64 sans préfixe. */
export async function prepareImage(file: File): Promise<PreparedImage> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bmp.width * scale))
  canvas.height = Math.max(1, Math.round(bmp.height * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas')
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  bmp.close?.()
  const url = canvas.toDataURL('image/jpeg', JPEG_QUALITY)
  return { image: url.slice(url.indexOf(',') + 1), mimeType: 'image/jpeg' }
}
