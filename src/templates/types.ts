import type { ReactNode } from 'react'
import type { Identity } from '../domain/cv'

export type TemplateMeta = {
  id: string
  name: string
  columns: 1 | 2
  hasPhoto: boolean
  atsSafe: boolean
}

/** single : une colonne ; sidebar-* : colonne latérale (contact, compétences, langues, centres d'intérêt) sur la page 1. */
export type TemplateLayout = 'single' | 'sidebar-left' | 'sidebar-right'

export type HeaderProps = {
  /** Identité déjà nettoyée ; photo à null si absente. */
  identity: Identity
  /** false quand le contact est rendu dans la colonne latérale. */
  withContacts: boolean
}

export type TemplateDef = {
  meta: TemplateMeta
  layout: TemplateLayout
  /** Photo en tête de la colonne latérale (sinon, c'est l'en-tête qui la gère). */
  photoInSidebar: boolean
  Header: (props: HeaderProps) => ReactNode
  /** Styles du modèle, tous préfixés par `.tpl-<id>`. */
  css: string
}
