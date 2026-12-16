import type { ReactNode } from 'react'
import type { Identity } from '../domain/cv'

/** Vignette schématique du sélecteur de modèles (aucun rendu complet du CV). */
export type TemplatePreview = {
  /** Bandeau d'en-tête : couleur pleine (accent), clair, ou absent. */
  band: 'accent' | 'light' | 'none'
  /** Colonne latérale (null : une seule colonne). */
  side: 'left' | 'right' | null
  /** Colonne latérale sombre (modèle Technique). */
  sideDark?: boolean
  photo: 'round' | 'square' | null
  /** Pied de page coloré. */
  footer: boolean
}

export type TemplateMeta = {
  id: string
  name: string
  columns: 1 | 2
  hasPhoto: boolean
  atsSafe: boolean
  preview: TemplatePreview
}

/** single : une colonne ; sidebar-* : colonne latérale paginée comme la colonne principale. */
export type TemplateLayout = 'single' | 'sidebar-left' | 'sidebar-right'

/** Rubriques d'un CV Magic CV, placées par chaque modèle dans la colonne principale ou latérale. */
export type SectionKey = 'profil' | 'experience' | 'formation' | 'competences' | 'outils' | 'qualites' | 'langues' | 'interets'

export type HeaderProps = {
  /** Identité déjà nettoyée ; photo à null si absente. */
  identity: Identity
}

export type PageChromeProps = {
  identity: Identity
  page: number
  total: number
}

export type TemplateDef = {
  meta: TemplateMeta
  layout: TemplateLayout
  /**
   * band : l'en-tête (nom, photo, contact) occupe toute la largeur en haut de la page 1.
   * side : il ouvre la colonne latérale de la page 1 (modèle Technique).
   */
  headerIn: 'band' | 'side'
  /** Photo en tête de la colonne latérale de la page 1 (Classique) plutôt que dans l'en-tête. */
  photoInSidebar?: boolean
  main: SectionKey[]
  side: SectionKey[]
  /**
   * Rubriques que l'équilibrage peut passer dans l'autre colonne (placement par défaut : `main` / `side`).
   * Les autres restent épinglées. Ignoré sur une colonne.
   */
  movable?: SectionKey[]
  Header: (props: HeaderProps) => ReactNode
  /** Bandeau des pages suivantes (« Nom — Page 2 »). */
  Continuation: (props: PageChromeProps) => ReactNode
  /** Pied de page (site web ou nom, numéro de page). */
  Footer: (props: PageChromeProps) => ReactNode
  /** Styles du modèle, tous préfixés par `.tpl-<id>`. */
  css: string
}
