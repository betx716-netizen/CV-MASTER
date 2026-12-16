import type { CV } from '../domain/cv'
import { cleanText } from '../domain/sanitize'

export type TailorResult = { keywords: string[]; cv: { profile: string; skills: string[] } }

const isStrArr = (x: unknown): x is string[] => Array.isArray(x) && x.every((s) => typeof s === 'string')

/** Contrôle la forme de la réponse du serveur ; null = « l'IA n'a pas compris ». */
export function parseTailorResult(raw: unknown): TailorResult | null {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>
  const cv = (typeof r.cv === 'object' && r.cv !== null ? r.cv : {}) as Record<string, unknown>
  if (!isStrArr(r.keywords) || typeof cv.profile !== 'string' || !isStrArr(cv.skills)) return null
  return { keywords: r.keywords.map(cleanText).filter(Boolean), cv: { profile: cv.profile, skills: cv.skills } }
}

/** CV adapté : profil et compétences proposés par l'IA ; un champ vide ne remplace jamais une saisie. */
export function applyTailor(cv: CV, result: TailorResult): CV {
  const profile = cleanText(result.cv.profile)
  const skills = result.cv.skills.map(cleanText).filter(Boolean)
  return { ...cv, profile: profile || cv.profile, skills: skills.length ? skills : cv.skills }
}

/** « Adapté : <titre> », le titre étant celui saisi ou la première ligne de l'offre (40 caractères max). */
export function tailorTitle(title: string, offer: string): string {
  const t = cleanText(title) || cleanText(offer.split('\n').find((l) => l.trim()) ?? '')
  return t.slice(0, 40).trim()
}

export const tailorLabel = (title: string): string => (title ? `Adapté : ${title}` : 'Adapté (IA)')
