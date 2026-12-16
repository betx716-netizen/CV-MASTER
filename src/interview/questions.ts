import type { CV, Identity } from '../domain/cv'

/** Chemin typé d'une réponse dans le CV (ou 'gate.*' pour une question oui/non qui n'écrit rien). */
export type QuestionField =
  | `identity.${Exclude<keyof Identity, 'photo' | 'email'>}`
  | 'education.degree'
  | 'education.school'
  | 'education.year'
  | 'experience.role'
  | 'experience.company'
  | 'experience.start'
  | 'experience.end'
  | 'experience.bullets'
  | 'skills'
  | 'itTools'
  | 'softSkills'
  | 'languages'
  | 'interests'
  | 'gate.worked'
  | 'gate.anotherExperience'

/** Réponses oui/non données pendant l'entretien (elles ne vont pas dans le CV). */
export type Gates = { worked?: boolean }

export type Question = {
  id: string
  ask: string
  field: QuestionField
  yesNo?: boolean
  placeholder?: string
  skipIf?: (cv: CV, gates: Gates) => boolean
}

export const questions: Question[] = [
  { id: 'prenom', ask: 'Quel est votre prénom ?', field: 'identity.firstName' },
  { id: 'nom', ask: 'Quel est votre nom de famille ?', field: 'identity.lastName' },
  { id: 'tel', ask: 'Quel est votre numéro de téléphone ?', field: 'identity.phone', placeholder: '07 00 00 00 00' },
  { id: 'ville', ask: 'Dans quelle ville habitez-vous ?', field: 'identity.city', placeholder: 'Abidjan' },
  { id: 'metier', ask: 'Quel métier voulez-vous faire ? (le poste que vous cherchez)', field: 'identity.title', placeholder: 'Secrétaire, vendeur, comptable…' },
  { id: 'diplome', ask: 'Quel est votre dernier diplôme ?', field: 'education.degree', placeholder: 'BTS, Licence, BAC…' },
  { id: 'ecole', ask: 'Dans quelle école ou quel centre ?', field: 'education.school' },
  { id: 'annee', ask: 'En quelle année l\'avez-vous obtenu ?', field: 'education.year', placeholder: '2024' },
  { id: 'a-travaille', ask: 'Avez-vous déjà travaillé, même un petit boulot ?', field: 'gate.worked', yesNo: true },
  { id: 'exp-poste', ask: 'Quel était votre poste ?', field: 'experience.role', skipIf: (_, g) => g.worked === false },
  { id: 'exp-lieu', ask: 'Où avez-vous travaillé ? (nom de l\'entreprise ou du lieu)', field: 'experience.company', skipIf: (_, g) => g.worked === false },
  { id: 'exp-debut', ask: 'Vous avez commencé en quelle année ?', field: 'experience.start', placeholder: '2022', skipIf: (_, g) => g.worked === false },
  {
    id: 'exp-fin',
    ask: 'Y êtes-vous toujours ? Sinon, vous avez arrêté en quelle année ?',
    field: 'experience.end',
    placeholder: 'Toujours, ou 2024',
    skipIf: (_, g) => g.worked === false,
  },
  {
    id: 'exp-taches',
    ask: 'Qu\'est-ce que vous faisiez là-bas ?',
    field: 'experience.bullets',
    placeholder: 'Séparez chaque tâche par un point-virgule ;',
    skipIf: (_, g) => g.worked === false,
  },
  { id: 'exp-autre', ask: 'Une autre expérience ?', field: 'gate.anotherExperience', yesNo: true, skipIf: (_, g) => g.worked === false },
  { id: 'competences', ask: 'Qu\'est-ce que vous savez faire ?', field: 'skills', placeholder: 'Word, Excel, accueil des clients…' },
  { id: 'outils', ask: 'Quels logiciels ou outils informatiques savez-vous utiliser ?', field: 'itTools', placeholder: 'Word, Excel, Internet, WhatsApp Business…' },
  { id: 'qualites', ask: 'Quelles sont vos qualités ? (comment vous travaillez)', field: 'softSkills', placeholder: 'Sérieux, ponctuel, bon contact…' },
  { id: 'langues', ask: 'Quelles langues parlez-vous ?', field: 'languages', placeholder: 'Français, Anglais…' },
  { id: 'interets', ask: 'Qu\'est-ce que vous aimez faire quand vous ne travaillez pas ?', field: 'interests', placeholder: 'Football, musique…' },
]

/** Identifiants des éléments en cours de remplissage (créés à la première réponse non vide). */
export type Cursor = { experienceId: string; educationId: string }

/** « non », « n », « no » (casse et accents ignorés) = non ; toute autre réponse = oui. */
export function isNo(raw: string): boolean {
  return /^(non|no|n)\b/i.test(raw.trim())
}

/** Première année plausible (1950 à cette année) trouvée n'importe où dans la réponse. */
export function parseYear(raw: string): string | null {
  const max = new Date().getFullYear()
  for (const m of raw.matchAll(/\b(19|20)\d{2}\b/g)) {
    const y = Number(m[0])
    if (y >= 1950 && y <= max) return m[0]
  }
  return null
}

const STILL_THERE = /^\s*(oui|toujours|encore|yes)\b/i
export const YEAR_HINT = 'Indiquez une année, ex. 2021'

/** Message d'aide si la réponse n'est pas utilisable pour cette question, sinon null. Une réponse vide se passe. */
export function checkAnswer(q: Question, raw: string): string | null {
  if (!raw.trim()) return null
  switch (q.field) {
    case 'experience.start':
    case 'education.year':
      return parseYear(raw) ? null : YEAR_HINT
    case 'experience.end':
      return STILL_THERE.test(raw) || parseYear(raw) ? null : YEAR_HINT
    default:
      return null
  }
}

/** Ajoute les nouvelles valeurs à la liste existante, sans doublon (casse ignorée). */
function mergeUnique<T>(existing: T[], added: T[], key: (t: T) => string): T[] {
  const seen = new Set(existing.map((t) => key(t).toLowerCase()))
  const out = [...existing]
  for (const t of added) {
    const k = key(t).toLowerCase()
    if (!seen.has(k)) {
      seen.add(k)
      out.push(t)
    }
  }
  return out
}

const splitList = (raw: string, sep: RegExp = /[,;\n]/) =>
  raw
    .split(sep)
    .map((s) => s.trim())
    .filter(Boolean)

/** Découpe sur , ; et retours à la ligne, sauf dans des parenthèses : « Anglais (courant, B2), Français ». */
function splitOutsideParens(raw: string): string[] {
  const parts: string[] = []
  let depth = 0
  let cur = ''
  for (const ch of raw) {
    if (ch === '(') depth++
    else if (ch === ')') depth = Math.max(0, depth - 1)
    if (depth === 0 && /[,;\n]/.test(ch)) {
      parts.push(cur)
      cur = ''
    } else cur += ch
  }
  parts.push(cur)
  return parts.map((s) => s.trim()).filter(Boolean)
}

/** « Anglais (courant) », « Anglais - courant » ou « Anglais » → { name, level }. */
function parseLanguage(item: string): { name: string; level: string } {
  const m = item.match(/^([^(]*?)\s*(?:\((.*?)\)?|[-–:]\s*(.+))$/)
  if (!m) return { name: item, level: '' }
  return { name: m[1].trim() || item, level: (m[2] ?? m[3] ?? '').trim() }
}

/** Écrit la réponse dans une copie du CV. Une réponse vide n'écrit rien. Les textes sont gardés tels que saisis (hors espaces autour). */
export function applyAnswer(cv: CV, q: Question, raw: string, cursor: Cursor): CV {
  const value = raw.trim()
  if (!value) return cv
  switch (q.field) {
    case 'identity.firstName':
    case 'identity.lastName':
    case 'identity.phone':
    case 'identity.city':
    case 'identity.website':
    case 'identity.title': {
      const key = q.field.slice('identity.'.length) as 'firstName' | 'lastName' | 'phone' | 'city' | 'title' | 'website'
      return { ...cv, identity: { ...cv.identity, [key]: value } }
    }
    case 'education.degree':
    case 'education.school':
    case 'education.year': {
      const key = q.field.slice('education.'.length) as 'degree' | 'school' | 'year'
      const val = key === 'year' ? (parseYear(value) ?? value) : value
      const id = cursor.educationId
      const exists = cv.education.some((e) => e.id === id)
      const education = exists
        ? cv.education.map((e) => (e.id === id ? { ...e, [key]: val } : e))
        : [...cv.education, { id, degree: '', school: '', year: '', [key]: val }]
      return { ...cv, education }
    }
    case 'experience.role':
    case 'experience.company':
    case 'experience.start':
    case 'experience.end':
    case 'experience.bullets': {
      const id = cursor.experienceId
      const patch =
        q.field === 'experience.role' ? { role: value }
        : q.field === 'experience.company' ? { company: value }
        : q.field === 'experience.start' ? { start: parseYear(value) ?? value }
        // « oui », « toujours »… = poste en cours (end = null) ; sinon l'année d'arrêt.
        : q.field === 'experience.end' ? { end: STILL_THERE.test(value) ? null : (parseYear(value) ?? value) }
        : { bullets: splitList(value, /[;\n]/) }
      const exists = cv.experiences.some((e) => e.id === id)
      const experiences = exists
        ? cv.experiences.map((e) => (e.id === id ? { ...e, ...patch } : e))
        : [...cv.experiences, { id, role: '', company: '', city: '', start: '', end: null, bullets: [], ...patch }]
      return { ...cv, experiences }
    }
    case 'skills':
      return { ...cv, skills: mergeUnique(cv.skills, splitList(value), (x) => x) }
    case 'itTools':
      return { ...cv, itTools: mergeUnique(cv.itTools, splitList(value), (x) => x) }
    case 'softSkills':
      return { ...cv, softSkills: mergeUnique(cv.softSkills, splitList(value), (x) => x) }
    case 'interests':
      return { ...cv, interests: mergeUnique(cv.interests, splitList(value), (x) => x) }
    case 'languages':
      return { ...cv, languages: mergeUnique(cv.languages, splitOutsideParens(value).map(parseLanguage), (l) => l.name) }
    case 'gate.worked':
    case 'gate.anotherExperience':
      return cv
  }
}
