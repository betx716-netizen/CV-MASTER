import { describe, expect, it } from 'vitest'
import { emptyCV } from '../domain/cv'
import { matchScore } from './score'

function cvWith() {
  const cv = emptyCV('c1')
  cv.profile = 'Caissière organisée'
  cv.skills = ['Excel', 'Accueil client']
  cv.experiences = [{ id: 'e1', role: 'Vendeuse', company: 'Prosuma', city: '', start: '2019', end: null, bullets: ['Gestion de la CAISSE'] }]
  return cv
}

describe('matchScore', () => {
  it('4 mots-clés dont 3 présents : 75 % et 1 manquant', () => {
    expect(matchScore(cvWith(), ['excel', 'accueil client', 'caissière', 'Anglais'])).toEqual({ percent: 75, missing: ['Anglais'] })
  })
  it('sans accents ni casse, mots entiers seulement', () => {
    const cv = cvWith()
    expect(matchScore(cv, ['CAISSIERE', 'gestion de la caisse']).percent).toBe(100)
    expect(matchScore(cv, ['Exce']).percent).toBe(0)
  })
  it('doublons ignorés ; liste vide = 0 %', () => {
    expect(matchScore(cvWith(), ['Excel', 'excel', 'Python'])).toEqual({ percent: 50, missing: ['Python'] })
    expect(matchScore(cvWith(), [])).toEqual({ percent: 0, missing: [] })
  })
})
