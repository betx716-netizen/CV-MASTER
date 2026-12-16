import type { CV } from '../domain/cv'
import { demoCV } from '../templates/demo'

/** CV vide pour l'aperçu : ni nom ni expérience. Dès qu'un champ est saisi, le vrai CV s'affiche. */
export function showsExample(cv: CV): boolean {
  const { firstName, lastName } = cv.identity
  return !firstName.trim() && !lastName.trim() && cv.experiences.length === 0
}

/** CV d'exemple dans le modèle et la mise en page choisis. Jamais enregistré ni imprimé. */
export function exampleFor(cv: Pick<CV, 'templateId' | 'accentColor' | 'paperSize' | 'fontScale'>): CV {
  const { templateId, accentColor, paperSize, fontScale } = cv
  return { ...demoCV, templateId, accentColor, paperSize, fontScale }
}
