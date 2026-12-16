import type { CV } from '../domain/cv'

/**
 * Chemins des champs remplis par un import (avant/après), pour la surbrillance de l'éditeur.
 * Expériences et formations : par id (`experiences.<id>.bullets`) ; compétences, intérêts, langues : par position.
 */
export function changedPaths(before: CV, after: CV): string[] {
  const out: string[] = []
  const diff = (path: string, a: string, b: string) => {
    if (b.trim() !== '' && a !== b) out.push(path)
  }
  for (const k of ['firstName', 'lastName', 'title', 'phone', 'email', 'city'] as const) diff(`identity.${k}`, before.identity[k], after.identity[k])
  diff('profile', before.profile, after.profile)
  for (const e of after.experiences) {
    const o = before.experiences.find((x) => x.id === e.id)
    for (const k of ['role', 'company', 'city', 'start'] as const) diff(`experiences.${e.id}.${k}`, o?.[k] ?? '', e[k])
    diff(`experiences.${e.id}.end`, o?.end ?? '', e.end ?? '')
    diff(`experiences.${e.id}.bullets`, (o?.bullets ?? []).join('\n'), e.bullets.join('\n'))
  }
  for (const e of after.education) {
    const o = before.education.find((x) => x.id === e.id)
    for (const k of ['degree', 'school', 'year'] as const) diff(`education.${e.id}.${k}`, o?.[k] ?? '', e[k])
  }
  after.skills.forEach((s, i) => diff(`skills.${i}`, before.skills[i] ?? '', s))
  after.itTools.forEach((s, i) => diff(`itTools.${i}`, before.itTools[i] ?? '', s))
  after.softSkills.forEach((s, i) => diff(`softSkills.${i}`, before.softSkills[i] ?? '', s))
  diff('identity.website', before.identity.website, after.identity.website)
  after.interests.forEach((s, i) => diff(`interests.${i}`, before.interests[i] ?? '', s))
  after.languages.forEach((l, i) => {
    diff(`languages.${i}.name`, before.languages[i]?.name ?? '', l.name)
    diff(`languages.${i}.level`, before.languages[i]?.level ?? '', l.level)
  })
  return out
}
