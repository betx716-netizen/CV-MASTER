import type { TitledSection } from '../templates/ats'

/** Ordre des rubriques pour Alt+1..6. */
export const SECTION_ORDER: TitledSection[] = ['profil', 'experience', 'formation', 'competences', 'langues', 'interets']

export type ShortcutHandlers = {
  addItem: () => void
  print: () => void
  exportPdf: () => void
  goToSection: (s: TitledSection) => void
}

/** Ctrl+Entrée = ajouter un élément, Ctrl+P = imprimer, Ctrl+S = PDF, Alt+1..6 = aller à la rubrique. Renvoie true si traité. */
export function handleShortcut(e: KeyboardEvent, h: ShortcutHandlers): boolean {
  const ctrl = e.ctrlKey || e.metaKey
  if (ctrl && e.key === 'Enter') return run(e, h.addItem)
  if (ctrl && !e.altKey && e.key.toLowerCase() === 'p') return run(e, h.print)
  if (ctrl && !e.altKey && e.key.toLowerCase() === 's') return run(e, h.exportPdf)
  if (e.altKey && !ctrl) {
    const n = /^Digit([1-6])$/.exec(e.code)?.[1] ?? (/^[1-6]$/.test(e.key) ? e.key : null)
    if (n) return run(e, () => h.goToSection(SECTION_ORDER[Number(n) - 1]))
  }
  return false
}

function run(e: KeyboardEvent, fn: () => void): true {
  e.preventDefault()
  fn()
  return true
}
