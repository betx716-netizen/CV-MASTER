import type { CV } from '../domain/cv'
import { pdfTitle } from './exportPdf'

/** Numéro au format international, chiffres seuls (indicatif +225 par défaut). '' si aucun numéro exploitable. */
export function normalizePhone(raw: string, defaultCountry = '225'): string {
  const s = raw.trim()
  if (!s) return ''
  const d = s.replace(/\D/g, '')
  if (!d) return ''
  if (s.startsWith('+')) return d
  if (d.startsWith('00')) return d.slice(2)
  if (d.startsWith(defaultCountry) && d.length > 10) return d
  return defaultCountry + d
}

export const pdfFileName = (cv: CV): string => `${pdfTitle(cv)}.pdf`
export const pngFileName = (cv: CV): string => `${pdfTitle(cv)}.png`

export function whatsappMessage(cv: CV, cyberName?: string | null): string {
  const first = cv.identity.firstName.trim()
  return `Bonjour${first ? ` ${first}` : ''}, voici votre CV.${cyberName?.trim() ? ` — ${cyberName.trim()}` : ''}`
}

export function whatsappUrl(cv: CV, cyberName?: string | null): string {
  const phone = normalizePhone(cv.identity.phone)
  return `https://wa.me/${phone}?text=${encodeURIComponent(whatsappMessage(cv, cyberName))}`
}

const pages = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('.cv-document > .a4-page')]

/** Style forcé sur la copie rendue : sans le zoom de l'aperçu ni l'ombre. */
const flat = { transform: 'none', margin: '0', boxShadow: 'none' }

async function renderPage(el: HTMLElement, type: 'jpeg' | 'png'): Promise<string> {
  const { toJpeg, toPng } = await import('html-to-image')
  const opts = { pixelRatio: 2, backgroundColor: '#ffffff', width: el.offsetWidth, height: el.offsetHeight, style: flat, cacheBust: false }
  await document.fonts?.ready
  return type === 'png' ? toPng(el, opts) : toJpeg(el, { ...opts, quality: 0.92 })
}

/** PDF image (une image JPEG 2× par page, A4 ou A3 selon le CV). Généré dans le navigateur, rien n'est envoyé. */
export async function buildPdf(cv: CV): Promise<File> {
  const els = pages()
  if (!els.length) throw new Error('Aperçu du CV introuvable')
  const { jsPDF } = await import('jspdf')
  const format = cv.paperSize === 'A3' ? 'a3' : 'a4'
  const doc = new jsPDF({ unit: 'mm', format, orientation: 'portrait', compress: true })
  const w = doc.internal.pageSize.getWidth()
  const h = doc.internal.pageSize.getHeight()
  for (let i = 0; i < els.length; i++) {
    if (i > 0) doc.addPage(format, 'portrait')
    doc.addImage(await renderPage(els[i], 'jpeg'), 'JPEG', 0, 0, w, h, undefined, 'FAST')
  }
  doc.setProperties({ title: pdfTitle(cv) })
  return new File([doc.output('blob')], pdfFileName(cv), { type: 'application/pdf' })
}

export async function buildPng(cv: CV): Promise<File> {
  const el = pages()[0]
  if (!el) throw new Error('Aperçu du CV introuvable')
  const blob = await (await fetch(await renderPage(el, 'png'))).blob()
  return new File([blob], pngFileName(cv), { type: 'image/png' })
}

export function download(file: File): void {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** Vrai si le navigateur sait partager un fichier (Chrome Android / Windows). */
export function canShareFiles(): boolean {
  try {
    const probe = new File([''], 'cv.pdf', { type: 'application/pdf' })
    return typeof navigator.share === 'function' && !!navigator.canShare?.({ files: [probe] })
  } catch {
    return false
  }
}

export async function shareFile(file: File, cv: CV, cyberName?: string | null): Promise<void> {
  try {
    await navigator.share({ files: [file], title: file.name, text: whatsappMessage(cv, cyberName) })
  } catch (e) {
    if ((e as Error)?.name !== 'AbortError') throw e
  }
}
