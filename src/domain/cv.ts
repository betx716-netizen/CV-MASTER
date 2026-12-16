import { z } from 'zod'

const identitySchema = z.object({
  firstName: z.string(),
  lastName: z.string(),
  title: z.string(),
  phone: z.string(),
  email: z.string(),
  city: z.string(),
  photo: z.string().nullable(),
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
  identity: identitySchema,
  profile: z.string(),
  experiences: z.array(experienceSchema),
  education: z.array(educationSchema),
  skills: z.array(z.string()),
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

export const DEFAULT_TEMPLATE_ID = 'classique'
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
    identity: { firstName: '', lastName: '', title: '', phone: '', email: '', city: '', photo: null },
    profile: '',
    experiences: [],
    education: [],
    skills: [],
    languages: [],
    interests: [],
    createdAt: now,
    updatedAt: now,
  }
}
