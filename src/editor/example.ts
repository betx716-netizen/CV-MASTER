import type { CV } from '../domain/cv'
import { demoCV } from '../templates/demo'

/** Aucun contenu réel : ni profil, ni expérience, ni formation, ni compétence (l'identité est ignorée). */
export function showsExample(cv: CV): boolean {
  return !cv.profile.trim() && cv.experiences.length === 0 && cv.education.length === 0 && !cv.skills.some((s) => s.trim())
}

/** CV d'exemple (modèle et mise en page choisis) avec l'identité réelle du client là où elle est remplie. Jamais enregistré ni imprimé. */
export function exampleFor(cv: CV): CV {
  const { templateId, accentColor, paperSize, fontScale } = cv
  const identity = { ...demoCV.identity }
  for (const k of ['firstName', 'lastName', 'title', 'phone', 'email', 'city', 'website'] as const) {
    if (cv.identity[k].trim()) identity[k] = cv.identity[k]
  }
  if (cv.identity.photo) identity.photo = cv.identity.photo
  return { ...demoCV, templateId, accentColor, paperSize, fontScale, identity }
}
