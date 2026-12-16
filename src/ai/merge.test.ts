import { describe, expect, it } from 'vitest'
import { emptyCV } from '../domain/cv'
import { mergeParsed } from './merge'

describe('mergeParsed', () => {
  it('ne remplace pas un nom déjà saisi, remplit les champs vides', () => {
    const cv = emptyCV('c1')
    cv.identity.lastName = 'Kouassi'
    const out = mergeParsed(cv, { identity: { ...cv.identity, lastName: 'KOFFI', firstName: 'Awa 😀', city: 'Abidjan' } })
    expect(out.identity.lastName).toBe('Kouassi')
    expect(out.identity.firstName).toBe('Awa')
    expect(out.identity.city).toBe('Abidjan')
    expect(cv.identity.firstName).toBe('') // pas de mutation
  })
  it('garde profil et listes saisis ; ajoute expériences/formations sans doublon', () => {
    const cv = emptyCV('c1')
    cv.profile = 'Mon profil'
    cv.skills = ['Excel']
    cv.experiences = [{ id: 'e1', role: 'Caissière', company: 'Prosuma', city: '', start: '2019', end: '2022', bullets: [] }]
    const out = mergeParsed(cv, {
      profile: 'Autre',
      skills: ['excel', 'Accueil'],
      experiences: [
        { id: '', role: 'caissière', company: 'PROSUMA', city: 'Abidjan', start: '2019', end: '2022', bullets: ['x'] },
        { id: '', role: 'Vendeuse', company: 'CDCI', city: '', start: '2023', end: null, bullets: [] },
      ],
      education: [{ id: '', degree: 'BTS', school: 'IUPA', year: '2018' }],
    })
    expect(out.profile).toBe('Mon profil')
    expect(out.skills).toEqual(['Excel', 'Accueil'])
    expect(out.experiences.map((e) => e.company)).toEqual(['Prosuma', 'CDCI'])
    expect(out.experiences[0]).toEqual(cv.experiences[0])
    expect(out.experiences[1].id).not.toBe('')
    expect(out.education).toHaveLength(1)
  })
  it('ignore les valeurs mal typées sans planter', () => {
    const cv = emptyCV('c1')
    expect(mergeParsed(cv, { identity: null } as never)).toEqual(cv)
  })
})

describe('mergeParsed : champs Magic CV', () => {
  it('ajoute outils et qualités sans doublon, remplit le site web vide sans écraser', () => {
    const cv = emptyCV('c1')
    cv.itTools = ['Excel']
    cv.identity.website = 'monsite.ci'
    const out = mergeParsed(cv, { itTools: ['excel', 'Word'], softSkills: ['Sérieux'], identity: { ...cv.identity, website: 'autre.com' } })
    expect(out.itTools).toEqual(['Excel', 'Word'])
    expect(out.softSkills).toEqual(['Sérieux'])
    expect(out.identity.website).toBe('monsite.ci')
    const out2 = mergeParsed(emptyCV('c1'), { identity: { ...cv.identity, website: 'autre.com' } })
    expect(out2.identity.website).toBe('autre.com')
  })
})
