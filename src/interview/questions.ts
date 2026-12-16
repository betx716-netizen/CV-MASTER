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
  { id: 'prenom', ask: 'Quel est ton prénom ?', field: 'identity.firstName' },
  { id: 'nom', ask: 'Quel est ton nom de famille ?', field: 'identity.lastName' },
  { id: 'tel', ask: 'Quel est ton numéro de téléphone ?', field: 'identity.phone', placeholder: '07 00 00 00 00' },
  { id: 'ville', ask: 'Dans quelle ville tu habites ?', field: 'identity.city', placeholder: 'Abidjan' },
  { id: 'metier', ask: 'Quel métier tu veux faire ? (le poste que tu cherches)', field: 'identity.title', placeholder: 'Secrétaire, vendeur, comptable…' },
  { id: 'diplome', ask: 'Quel est ton dernier diplôme ?', field: 'education.degree', placeholder: 'BTS, Licence, BAC…' },
  { id: 'ecole', ask: 'Dans quelle école ou quel centre ?', field: 'education.school' },
  { id: 'annee', ask: 'En quelle année tu l\'as eu ?', field: 'education.year', placeholder: '2024' },
  { id: 'a-travaille', ask: 'Tu as déjà travaillé, même un petit boulot ?', field: 'gate.worked', yesNo: true },
  { id: 'exp-poste', ask: 'Quel était ton poste ?', field: 'experience.role', skipIf: (_, g) => g.worked === false },
  { id: 'exp-lieu', ask: 'Où tu as travaillé ? (nom de l\'entreprise ou du lieu)', field: 'experience.company', skipIf: (_, g) => g.worked === false },
  { id: 'exp-debut', ask: 'Tu as commencé en quelle année ?', field: 'experience.start', placeholder: '2022', skipIf: (_, g) => g.worked === false },
  {
    id: 'exp-fin',
    ask: 'Tu y es toujours ? Sinon, tu as arrêté en quelle année ?',
    field: 'experience.end',
    placeholder: 'Toujours, ou 2024',
    skipIf: (_, g) => g.worked === false,
  },
  {
    id: 'exp-taches',
    ask: 'Qu\'est-ce que tu faisais là-bas ?',
    field: 'experience.bullets',
    placeholder: 'Sépare chaque tâche par un point-virgule ;',
    skipIf: (_, g) => g.worked === false,
  },
  { id: 'exp-autre', ask: 'Une autre expérience ?', field: 'gate.anotherExperience', yesNo: true, skipIf: (_, g) => g.worked === false },
  { id: 'competences', ask: 'Qu\'est-ce que tu sais faire ?', field: 'skills', placeholder: 'Word, Excel, accueil des clients…' },
  { id: 'langues', ask: 'Quelles langues tu parles ?', field: 'languages', placeholder: 'Français, Anglais…' },
  { id: 'interets', ask: 'Qu\'est-ce que tu aimes faire quand tu ne travailles pas ?', field: 'interests', placeholder: 'Football, musique…' },
]

/** Identifiants des éléments en cours de remplissage (créés à la première réponse non vide). */
export type Cursor = { experienceId: string; educationId: string }

/** « non », « n », « no » (casse et accents ignorés) = non ; toute autre réponse = oui. */
export function isNo(raw: string): boolean {
  return /^(non|no|n)\b/i.test(raw.trim())
}

const splitList = (raw: string, sep: RegExp = /[,;\n]/) =>
  raw
    .split(sep)
    .map((s) => s.trim())
    .filter(Boolean)

/** « Anglais (courant) », « Anglais - courant » ou « Anglais » → { name, level }. */
function parseLanguage(item: string): { name: string; level: string } {
  const m = item.match(/^(.*?)\s*(?:\(([^)]*)\)?|[-–:]\s*(.+))$/)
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
    case 'identity.title': {
      const key = q.field.slice('identity.'.length) as 'firstName' | 'lastName' | 'phone' | 'city' | 'title'
      return { ...cv, identity: { ...cv.identity, [key]: value } }
    }
    case 'education.degree':
    case 'education.school':
    case 'education.year': {
      const key = q.field.slice('education.'.length) as 'degree' | 'school' | 'year'
      const id = cursor.educationId
      const exists = cv.education.some((e) => e.id === id)
      const education = exists
        ? cv.education.map((e) => (e.id === id ? { ...e, [key]: value } : e))
        : [...cv.education, { id, degree: '', school: '', year: '', [key]: value }]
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
        : q.field === 'experience.start' ? { start: value }
        // « oui », « toujours »… = poste en cours (end = null) ; sinon l'année d'arrêt.
        : q.field === 'experience.end' ? { end: /^(oui|toujours|encore|yes)\b/i.test(value) ? null : value }
        : { bullets: splitList(value, /[;\n]/) }
      const exists = cv.experiences.some((e) => e.id === id)
      const experiences = exists
        ? cv.experiences.map((e) => (e.id === id ? { ...e, ...patch } : e))
        : [...cv.experiences, { id, role: '', company: '', city: '', start: '', end: null, bullets: [], ...patch }]
      return { ...cv, experiences }
    }
    case 'skills':
      return { ...cv, skills: splitList(value) }
    case 'interests':
      return { ...cv, interests: splitList(value) }
    case 'languages':
      return { ...cv, languages: splitList(value).map(parseLanguage) }
    case 'gate.worked':
    case 'gate.anotherExperience':
      return cv
  }
}
