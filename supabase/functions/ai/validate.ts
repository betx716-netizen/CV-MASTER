// Validation pure des sorties Gemini : aucune API Deno, testable sous Vitest.
// Règle d'or : l'IA n'invente jamais d'entreprise, d'école, de diplôme ni de compétence.
import type { AiAction } from './quota.ts'

export type ParsedExperience = { role: string; company: string; city: string; start: string; end: string | null; bullets: string[] }
export type ParsedEducation = { degree: string; school: string; year: string }
export type ParsedCv = {
  identity: { firstName: string; lastName: string; title: string; phone: string; email: string; city: string; website?: string }
  profile: string
  experiences: ParsedExperience[]
  education: ParsedEducation[]
  skills: string[]
  itTools?: string[]
  softSkills?: string[]
  languages: { name: string; level: string }[]
  interests: string[]
}
export type RephraseOutput = { text: string }
export type TailorExperience = { id: string; bullets: string[] }
export type TailorOutput = { keywords: string[]; cv: { profile: string; skills: string[]; experiences: TailorExperience[] } }

export type Validation = { ok: true; value: unknown } | { ok: false; error: string }

/** Minuscules, sans accents, ponctuation réduite à des espaces. */
export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/** Vrai si `value` (non vide) figure tel quel dans la source, aux accents et à la casse près. */
export function inSource(value: string, source: string): boolean {
  const v = normalize(value)
  return v === '' || ` ${normalize(source)} `.includes(` ${v} `)
}

const STOP = new Set(['avec', 'pour', 'dans', 'vous', 'nous', 'leur', 'leurs', 'cette', 'cela', 'sont', 'etre', 'avoir', 'plus', 'tout', 'tous', 'aussi', 'sans', 'chez', 'entre', 'dont', 'mais', 'donc', 'ainsi', 'votre', 'notre', 'sera', 'ainsi', 'fait', 'faire', 'poste', 'offre', 'recherche', 'cherchons', 'recherchons'])

/** Mots significatifs (4 lettres et plus) d'un texte, normalisés, hors mots vides. */
function offerTokens(text: string): string[] {
  return normalize(text).split(' ').filter((w) => w.length >= 4 && !STOP.has(w))
}

function allStrings(x: unknown): string[] {
  if (isStr(x)) return [x]
  if (Array.isArray(x)) return x.flatMap(allStrings)
  if (isObj(x)) return Object.values(x).flatMap(allStrings)
  return []
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const isStr = (x: unknown): x is string => typeof x === 'string'
const strArr = (x: unknown): x is string[] => Array.isArray(x) && x.every(isStr)

function str(o: Record<string, unknown>, k: string): string | undefined {
  const v = o[k]
  if (v === undefined || v === null) return ''
  return isStr(v) ? v : undefined
}

function parseCvShape(raw: unknown): ParsedCv | string {
  if (!isObj(raw)) return 'not an object'
  const id = isObj(raw.identity) ? raw.identity : raw.identity === undefined ? {} : null
  if (!id) return 'identity'
  const identity = { firstName: '', lastName: '', title: '', phone: '', email: '', city: '' }
  for (const k of Object.keys(identity) as (keyof typeof identity)[]) {
    const v = str(id, k)
    if (v === undefined) return `identity.${k}`
    identity[k] = v
  }
  const website = str(id, 'website')
  if (website === undefined) return 'identity.website'
  const profile = str(raw, 'profile')
  if (profile === undefined) return 'profile'
  const list = (k: string) => (raw[k] === undefined ? [] : raw[k])
  const exps = list('experiences')
  const edus = list('education')
  if (!Array.isArray(exps) || !Array.isArray(edus)) return 'lists'
  const experiences: ParsedExperience[] = []
  for (const e of exps) {
    if (!isObj(e)) return 'experience'
    const [role, company, city, start] = ['role', 'company', 'city', 'start'].map((k) => str(e, k))
    const end = e.end === null || e.end === undefined ? null : isStr(e.end) ? e.end : undefined
    const bullets = e.bullets === undefined ? [] : e.bullets
    if ([role, company, city, start].includes(undefined) || end === undefined || !strArr(bullets)) return 'experience'
    experiences.push({ role: role!, company: company!, city: city!, start: start!, end, bullets })
  }
  const education: ParsedEducation[] = []
  for (const e of edus) {
    if (!isObj(e)) return 'education'
    const [degree, school, year] = ['degree', 'school', 'year'].map((k) => str(e, k))
    if ([degree, school, year].includes(undefined)) return 'education'
    education.push({ degree: degree!, school: school!, year: year! })
  }
  const skills = list('skills')
  const interests = list('interests')
  const langs = list('languages')
  const itTools = list('itTools')
  const softSkills = list('softSkills')
  if (!strArr(skills) || !strArr(interests) || !strArr(itTools) || !strArr(softSkills) || !Array.isArray(langs)) return 'lists'
  const languages: { name: string; level: string }[] = []
  for (const l of langs) {
    if (!isObj(l)) return 'language'
    const name = str(l, 'name')
    const level = str(l, 'level')
    if (name === undefined || level === undefined) return 'language'
    languages.push({ name, level })
  }
  return {
    identity: website ? { ...identity, website } : identity,
    profile, experiences, education, skills,
    ...(itTools.length ? { itTools } : {}),
    ...(softSkills.length ? { softSkills } : {}),
    languages, interests,
  }
}

/**
 * Valide la sortie brute de Gemini (texte JSON ou objet déjà parsé).
 * `source` est le texte fourni par l'opérateur ; vide pour parse_image (rien à comparer).
 * `offer` : texte de l'offre, d'où doivent venir les mots-clés de tailor_to_offer.
 * `originalCv` : CV d'origine (tailor_to_offer), référence pour les puces et l'anti-invention.
 */
export function validateOutput(action: AiAction, raw: unknown, source: string, offer = '', originalCv: unknown = undefined): Validation {
  let data: unknown = raw
  if (isStr(raw)) {
    try {
      data = JSON.parse(raw)
    } catch {
      return { ok: false, error: 'invalid json' }
    }
  }
  switch (action) {
    case 'parse_text':
    case 'parse_image': {
      const cv = parseCvShape(data)
      if (isStr(cv)) return { ok: false, error: `schema: ${cv}` }
      if (action === 'parse_text') {
        for (const e of cv.experiences) if (!inSource(e.company, source)) return { ok: false, error: `invented company: ${e.company}` }
        for (const e of cv.education) {
          if (!inSource(e.school, source)) return { ok: false, error: `invented school: ${e.school}` }
          if (!inSource(e.degree, source)) return { ok: false, error: `invented degree: ${e.degree}` }
        }
      }
      return { ok: true, value: cv }
    }
    case 'rephrase': {
      if (!isObj(data) || !isStr(data.text) || data.text.trim() === '') return { ok: false, error: 'schema: text' }
      return { ok: true, value: { text: data.text } satisfies RephraseOutput }
    }
    case 'tailor_to_offer': {
      const cv = isObj(data) ? data.cv : undefined
      if (!isObj(data) || !strArr(data.keywords) || !isObj(cv) || !isStr(cv.profile) || !strArr(cv.skills)) return { ok: false, error: 'schema: tailor' }
      // Adapter = choisir et ordonner les compétences existantes, jamais en ajouter.
      for (const s of cv.skills) if (!inSource(s, source)) return { ok: false, error: `invented skill: ${s}` }
      // Mots-clés : seulement ceux de l'offre.
      const keywords = data.keywords.filter((k) => k.trim() !== '' && inSource(k, offer))
      if (keywords.length === 0) return { ok: false, error: 'no keyword from offer' }
      const orig = isObj(originalCv) ? originalCv : {}
      const origExps = (Array.isArray(orig.experiences) ? orig.experiences : []).filter(isObj)
      const rawExps = cv.experiences === undefined ? [] : cv.experiences
      if (!Array.isArray(rawExps)) return { ok: false, error: 'schema: experiences' }
      // Termes de l'offre : mots-clés renvoyés + mots de l'offre ; ils ne peuvent entrer dans un texte que s'ils figurent déjà dans le CV.
      const terms = [...new Set([...keywords.map(normalize), ...offerTokens(offer)])].filter(Boolean)
      const cvAll = normalize(allStrings(orig).join(' '))
      const invented = (text: string) => {
        const t = ` ${normalize(text)} `
        return terms.some((term) => t.includes(` ${term} `) && !` ${cvAll} `.includes(` ${term} `))
      }
      const origProfile = isStr(orig.profile) ? orig.profile : ''
      const profile = invented(cv.profile) ? origProfile : cv.profile
      const experiences: TailorExperience[] = []
      const seen = new Set<string>()
      for (const e of rawExps) {
        if (!isObj(e) || !isStr(e.id) || !strArr(e.bullets) || seen.has(e.id)) return { ok: false, error: 'schema: experience' }
        seen.add(e.id)
        const o = origExps.find((x) => x.id === e.id)
        if (!o) return { ok: false, error: `unknown experience: ${e.id}` }
        // Rôle, entreprise, ville et dates ne bougent jamais.
        for (const k of ['role', 'company', 'city', 'start', 'end'] as const)
          if (e[k] !== undefined && e[k] !== o[k]) return { ok: false, error: `experience field changed: ${k}` }
        const origBullets = Array.isArray(o.bullets) ? o.bullets : []
        if (e.bullets.length > origBullets.length) return { ok: false, error: 'experience: more bullets' }
        if (e.bullets.some(invented)) continue // réécriture écartée : l'expérience garde ses puces d'origine
        experiences.push({ id: e.id, bullets: e.bullets })
      }
      return { ok: true, value: { keywords, cv: { profile, skills: cv.skills, experiences } } satisfies TailorOutput }
    }
  }
}
