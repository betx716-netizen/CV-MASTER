/** Titres de rubriques standards (contraintes globales), reconnus par les logiciels ATS. */
export const SECTION_TITLES = {
  profil: 'Profil',
  experience: 'Expérience professionnelle',
  formation: 'Formation',
  competences: 'Compétences',
  outils: 'Outils informatiques',
  qualites: 'Qualités',
  langues: 'Langues',
  interets: "Centres d'intérêt",
} as const

export type TitledSection = keyof typeof SECTION_TITLES
export type SectionId = 'identite' | TitledSection

/**
 * Ordre de lecture du CV tel qu'un ATS le parcourt : les rubriques (`data-section`)
 * dans l'ordre du DOM, doublons consécutifs fusionnés. Le conteneur de mesure caché est ignoré.
 */
export function atsReadingOrder(root: HTMLElement): string[] {
  const order: string[] = []
  for (const el of root.querySelectorAll<HTMLElement>('[data-section]')) {
    if (el.closest('[data-measure]')) continue
    const section = el.dataset.section!
    if (order[order.length - 1] !== section) order.push(section)
  }
  return order
}
