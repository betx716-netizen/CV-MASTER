import type { CV } from '../domain/cv'

/** Nom de fichier suggéré (sans « .pdf », Chrome l'ajoute) : CV_<Nom>_<Prénom>, accents conservés, espaces → _. */
export function pdfTitle(cv: CV): string {
  const part = (s: string) =>
    s
      .replace(/[\\/:*?"<>|\p{Cc}]/gu, '')
      .trim()
      .replace(/\s+/gu, '_')
  const parts = [part(cv.identity.lastName), part(cv.identity.firstName)].filter(Boolean)
  return ['CV', ...parts].join('_')
}

/** Titre d'origine du document, tant qu'une impression est en cours (évite de « restaurer » le titre d'un export précédent). */
let titleBeforePrint: string | null = null

/**
 * Export PDF : « Enregistrer en PDF » du navigateur, avec le CSS d'impression (texte réel, A4).
 * Le titre du document devient le nom de fichier proposé, puis est restauré à la fin de l'impression.
 */
export function exportPdf(cv: CV): void {
  const restore = () => {
    window.removeEventListener('afterprint', restore)
    if (titleBeforePrint !== null) document.title = titleBeforePrint
    titleBeforePrint = null
  }
  if (titleBeforePrint === null) {
    titleBeforePrint = document.title
    window.addEventListener('afterprint', restore)
  }
  document.title = pdfTitle(cv)
  try {
    window.print()
  } catch (e) {
    restore()
    throw e
  }
}
