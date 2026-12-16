import type { CV } from '../domain/cv'
import { cleanText } from '../domain/sanitize'

export type TailorResult = { keywords: string[]; cv: { profile: string; skills: string[]; experiences: { id: string; bullets: string[] }[] } }

const isStrArr = (x: unknown): x is string[] => Array.isArray(x) && x.every((s) => typeof s === 'string')

/** Contrôle la forme de la réponse du serveur ; null = « l'IA n'a pas compris ». */
export function parseTailorResult(raw: unknown): TailorResult | null {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>
  const cv = (typeof r.cv === 'object' && r.cv !== null ? r.cv : {}) as Record<string, unknown>
  if (!isStrArr(r.keywords) || typeof cv.profile !== 'string' || !isStrArr(cv.skills)) return null
  const rawExps = cv.experiences === undefined ? [] : cv.experiences
  if (!Array.isArray(rawExps)) return null
  const experiences: { id: string; bullets: string[] }[] = []
  for (const e of rawExps) {
    const o = (typeof e === 'object' && e !== null ? e : {}) as Record<string, unknown>
    if (typeof o.id !== 'string' || !isStrArr(o.bullets)) return null
    experiences.push({ id: o.id, bullets: o.bullets })
  }
  return { keywords: r.keywords.map(cleanText).filter(Boolean), cv: { profile: cv.profile, skills: cv.skills, experiences } }
}

/** CV adapté : un champ vide ne remplace jamais une saisie ; les compétences omises par l'IA restent, après celles qu'elle a ordonnées. */
export function applyTailor(cv: CV, result: TailorResult): CV {
  const profile = cleanText(result.cv.profile)
  const key = (s: string) => cleanText(s).toLowerCase()
  const ordered = result.cv.skills.map(cleanText).filter(Boolean)
  const placed = new Set(ordered.map(key))
  const skills = [...ordered, ...cv.skills.filter((s) => !placed.has(key(s)))]
  const experiences = cv.experiences.map((e) => {
    const t = result.cv.experiences.find((x) => x.id === e.id)
    const bullets = t?.bullets.map(cleanText).filter(Boolean) ?? []
    return t && bullets.length > 0 && bullets.length <= e.bullets.length ? { ...e, bullets } : e
  })
  return { ...cv, profile: profile || cv.profile, skills, experiences }
}

/** « Adapté : <titre> », le titre étant celui saisi ou la première ligne de l'offre (40 caractères max). */
export function tailorTitle(title: string, offer: string): string {
  const t = cleanText(title) || cleanText(offer.split('\n').find((l) => l.trim()) ?? '')
  return t.slice(0, 40).trim()
}

export const tailorLabel = (title: string): string => (title ? `Adapté : ${title}` : 'Adapté (IA)')
