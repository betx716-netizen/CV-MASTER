import { DEFAULT_TEMPLATE_ID } from '../domain/cv'
import { bicolonne } from './bicolonne'
import { classique } from './classique'
import { compact } from './compact'
import { elegant } from './elegant'
import { moderne } from './moderne'
import { net } from './net'
import { photoGauche } from './photo-gauche'
import { sobre } from './sobre'
import type { TemplateDef, TemplateMeta } from './types'

export type { TemplateMeta } from './types'
export { SECTION_TITLES, atsReadingOrder } from './ats'

export const templateDefs: TemplateDef[] = [classique, sobre, net, moderne, bicolonne, photoGauche, elegant, compact]

export const templates: TemplateMeta[] = templateDefs.map((t) => t.meta)

/** Modèle demandé, ou le modèle par défaut si l'id est inconnu. */
export function getTemplate(id: string): TemplateDef {
  return (
    templateDefs.find((t) => t.meta.id === id) ?? templateDefs.find((t) => t.meta.id === DEFAULT_TEMPLATE_ID)!
  )
}
