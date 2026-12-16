import type { CV } from '../domain/cv'

/** Minuscules, sans accents, ponctuation réduite à des espaces. */
function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

function cvText(cv: CV): string {
  const { title } = cv.identity
  return [
    title,
    cv.profile,
    ...cv.experiences.flatMap((e) => [e.role, e.company, ...e.bullets]),
    ...cv.education.flatMap((e) => [e.degree, e.school]),
    ...cv.skills,
    ...cv.languages.map((l) => l.name),
    ...cv.interests,
  ].join(' \n ')
}

/** Part des mots-clés de l'offre présents dans le CV (calcul local, mots entiers, sans accents ni casse). */
export function matchScore(cv: CV, keywords: string[]): { percent: number; missing: string[] } {
  const text = ` ${normalize(cvText(cv))} `
  const seen = new Set<string>()
  const list = keywords.filter((k) => {
    const n = normalize(k)
    if (!n || seen.has(n)) return false
    seen.add(n)
    return true
  })
  const missing = list.filter((k) => !text.includes(` ${normalize(k)} `))
  const percent = list.length === 0 ? 0 : Math.round(((list.length - missing.length) / list.length) * 100)
  return { percent, missing }
}
