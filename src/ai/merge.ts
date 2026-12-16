import { cleanText } from '../domain/sanitize'
import type { CV, Education, Experience, Language } from '../domain/cv'

const isStr = (x: unknown): x is string => typeof x === 'string'
const arr = <T>(x: unknown): T[] => (Array.isArray(x) ? (x as T[]) : [])
const key = (...parts: string[]) => parts.map((p) => cleanText(p).toLowerCase()).join('|')
const fill = (current: string, incoming: unknown) => (current.trim() === '' && isStr(incoming) ? cleanText(incoming) : current)

/** Ajoute à `list` les éléments nouveaux (selon `k`), sans toucher aux existants. */
function addMissing<T>(list: T[], incoming: T[], k: (x: T) => string, valid: (x: T) => boolean, make: (x: T) => T): T[] {
  const seen = new Set(list.map(k))
  const out = [...list]
  for (const x of incoming) {
    if (!valid(x) || seen.has(k(x))) continue
    seen.add(k(x))
    out.push(make(x))
  }
  return out
}

/**
 * Fusionne une extraction IA dans le CV : remplit seulement les champs vides,
 * ajoute les éléments de liste absents, n'écrase jamais une saisie de l'opérateur.
 */
export function mergeParsed(current: CV, parsed: Partial<CV>): CV {
  const p = (typeof parsed === 'object' && parsed !== null ? parsed : {}) as Record<string, unknown>
  const id = (typeof p.identity === 'object' && p.identity !== null ? p.identity : {}) as Record<string, unknown>
  const identity = { ...current.identity }
  for (const k of ['firstName', 'lastName', 'title', 'phone', 'email', 'city'] as const) identity[k] = fill(identity[k], id[k])
  identity.website = fill(identity.website, id.website)

  const strings = (cur: string[], inc: unknown) =>
    addMissing(cur, arr<string>(inc).filter(isStr).map(cleanText), (s) => key(s), (s) => s !== '', (s) => s)

  return {
    ...current,
    identity,
    profile: fill(current.profile, p.profile),
    experiences: addMissing(
      current.experiences,
      arr<Experience>(p.experiences),
      (e) => key(e.role, e.company, e.start),
      (e) => typeof e === 'object' && e !== null && isStr(e.role) && isStr(e.company) && (e.role + e.company).trim() !== '',
      (e) => ({
        id: crypto.randomUUID(),
        role: cleanText(e.role),
        company: cleanText(e.company),
        city: isStr(e.city) ? cleanText(e.city) : '',
        start: isStr(e.start) ? cleanText(e.start) : '',
        end: isStr(e.end) ? cleanText(e.end) : null,
        bullets: arr<string>(e.bullets).filter(isStr).map(cleanText).filter(Boolean),
      }),
    ),
    education: addMissing(
      current.education,
      arr<Education>(p.education),
      (e) => key(e.degree, e.school),
      (e) => typeof e === 'object' && e !== null && isStr(e.degree) && isStr(e.school) && (e.degree + e.school).trim() !== '',
      (e) => ({ id: crypto.randomUUID(), degree: cleanText(e.degree), school: cleanText(e.school), year: isStr(e.year) ? cleanText(e.year) : '' }),
    ),
    skills: strings(current.skills, p.skills),
    itTools: strings(current.itTools, p.itTools),
    softSkills: strings(current.softSkills, p.softSkills),
    interests: strings(current.interests, p.interests),
    languages: addMissing(
      current.languages,
      arr<Language>(p.languages),
      (l) => key(l.name),
      (l) => typeof l === 'object' && l !== null && isStr(l.name) && l.name.trim() !== '',
      (l) => ({ name: cleanText(l.name), level: isStr(l.level) ? cleanText(l.level) : '' }),
    ),
  }
}
