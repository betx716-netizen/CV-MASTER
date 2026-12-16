import { DEFAULT_TEMPLATE_ID, migrateTemplateId } from '../domain/cv'
import { classic } from './classic'
import { compact } from './compact'
import { creative } from './creative'
import { elegant } from './elegant'
import { executive } from './executive'
import { minimalist } from './minimalist'
import { modern } from './modern'
import { technical } from './technical'
import type { TemplateDef, TemplateMeta } from './types'

export type { TemplateMeta } from './types'
export { SECTION_TITLES, atsReadingOrder } from './ats'

/** Les 8 modèles Magic CV, dans l'ordre de Magic CV. */
export const templateDefs: TemplateDef[] = [modern, classic, minimalist, elegant, creative, executive, technical, compact]

export const templates: TemplateMeta[] = templateDefs.map((t) => t.meta)

/** Modèle demandé (ancien id converti), ou le modèle par défaut si l'id est inconnu. */
export function getTemplate(id: string): TemplateDef {
  const wanted = migrateTemplateId(id)
  return templateDefs.find((t) => t.meta.id === wanted) ?? templateDefs.find((t) => t.meta.id === DEFAULT_TEMPLATE_ID)!
}
