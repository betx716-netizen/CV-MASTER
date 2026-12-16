import { z } from 'zod'

export const FONT_SCALE_MIN = 0.85
export const FONT_SCALE_MAX = 1.15

const identitySchema = z.object({
  firstName: z.string(),
  lastName: z.string(),
  title: z.string(),
  phone: z.string(),
  email: z.string(),
  city: z.string(),
  photo: z.string().nullable(),
  website: z.string().default(''),
})

const experienceSchema = z.object({
  id: z.string(),
  role: z.string(),
  company: z.string(),
  city: z.string(),
  start: z.string(),
  end: z.string().nullable(),
  bullets: z.array(z.string()),
})

const educationSchema = z.object({
  id: z.string(),
  degree: z.string(),
  school: z.string(),
  year: z.string(),
})

const languageSchema = z.object({
  name: z.string(),
  level: z.string(),
})

export const cvSchema = z.object({
  id: z.string(),
  clientId: z.string(),
  version: z.number().int().positive(),
  parentId: z.string().nullable(),
  label: z.string(),
  templateId: z.string(),
  accentColor: z.string(),
  paperSize: z.enum(['A4', 'A3']).default('A4'),
  fontScale: z.number().min(FONT_SCALE_MIN).max(FONT_SCALE_MAX).default(1),
  identity: identitySchema,
  profile: z.string(),
  experiences: z.array(experienceSchema),
  education: z.array(educationSchema),
  skills: z.array(z.string()),
  itTools: z.array(z.string()).default([]),
  softSkills: z.array(z.string()).default([]),
  languages: z.array(languageSchema),
  interests: z.array(z.string()),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export type CV = z.infer<typeof cvSchema>
export type Identity = CV['identity']
export type Experience = CV['experiences'][number]
export type Education = CV['education'][number]
export type Language = CV['languages'][number]

export const DEFAULT_TEMPLATE_ID = 'executive'

/** Anciens modèles (avant Magic CV) vers le modèle Magic CV le plus proche. */
export const LEGACY_TEMPLATE_IDS: Record<string, string> = {
  classique: 'minimalist',
  sobre: 'minimalist',
  net: 'executive',
  moderne: 'modern',
  bicolonne: 'elegant',
  'photo-gauche': 'classic',
  elegant: 'elegant',
  compact: 'compact',
}

export const TEMPLATE_IDS = ['modern', 'classic', 'minimalist', 'elegant', 'creative', 'executive', 'technical', 'compact'] as const

/** Id de modèle actuel : ancien id converti, id inconnu remplacé par le modèle par défaut. */
export function migrateTemplateId(id: unknown): string {
  if (typeof id !== 'string') return DEFAULT_TEMPLATE_ID
  if ((TEMPLATE_IDS as readonly string[]).includes(id)) return id
  return LEGACY_TEMPLATE_IDS[id] ?? DEFAULT_TEMPLATE_ID
}
export const DEFAULT_ACCENT_COLOR = '#1f3a5f'

export function emptyCV(clientId: string): CV {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    clientId,
    version: 1,
    parentId: null,
    label: 'Version 1',
    templateId: DEFAULT_TEMPLATE_ID,
    accentColor: DEFAULT_ACCENT_COLOR,
    paperSize: 'A4',
    fontScale: 1,
    identity: { firstName: '', lastName: '', title: '', phone: '', email: '', city: '', photo: null, website: '' },
    profile: '',
    experiences: [],
    education: [],
    skills: [],
    itTools: [],
    softSkills: [],
    languages: [],
    interests: [],
    createdAt: now,
    updatedAt: now,
  }
}

export type PaperSize = CV['paperSize']

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const strList = (x: unknown): string[] => (Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string') : [])

/**
 * Complète un CV lu depuis la base (ancien format sans site web, outils, qualités, format, taille du texte).
 * Ne lève jamais : une donnée ancienne ou abîmée reçoit les valeurs par défaut.
 */
export function normalizeCV(raw: CV): CV {
  const r = raw as unknown as Record<string, unknown>
  const id = isRecord(r.identity) ? r.identity : {}
  const scale = typeof r.fontScale === 'number' && Number.isFinite(r.fontScale) ? r.fontScale : 1
  return {
    ...raw,
    templateId: migrateTemplateId(r.templateId),
    identity: { ...raw.identity, website: typeof id.website === 'string' ? id.website : '' },
    itTools: strList(r.itTools),
    softSkills: strList(r.softSkills),
    paperSize: r.paperSize === 'A3' ? 'A3' : 'A4',
    fontScale: Math.min(FONT_SCALE_MAX, Math.max(FONT_SCALE_MIN, scale)),
  }
}
