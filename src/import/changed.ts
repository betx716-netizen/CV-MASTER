import type { CV } from '../domain/cv'

/** Toutes les valeurs texte non vides d'un CV (pour repérer ce qu'un import a ajouté). */
function strings(cv: CV): string[] {
  const { photo: _photo, ...id } = cv.identity
  return [
    ...Object.values(id),
    cv.profile,
    ...cv.experiences.flatMap((e) => [e.role, e.company, e.city, e.start, e.end ?? '', ...e.bullets]),
    ...cv.education.flatMap((e) => [e.degree, e.school, e.year]),
    ...cv.skills,
    ...cv.interests,
    ...cv.languages.flatMap((l) => [l.name, l.level]),
  ].filter((s) => s.trim() !== '')
}

/** Valeurs présentes après l'import et absentes avant : les champs à surligner dans l'éditeur. */
export function changedValues(before: CV, after: CV): string[] {
  const old = new Set(strings(before))
  return [...new Set(strings(after).filter((s) => !old.has(s)))]
}
