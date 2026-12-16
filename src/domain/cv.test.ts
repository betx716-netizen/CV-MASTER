import { describe, expect, it } from 'vitest'
import { cvSchema, emptyCV } from './cv'

describe('emptyCV', () => {
  it('produit un CV valide pour le client donné', () => {
    const cv = emptyCV('c1')
    expect(cv.clientId).toBe('c1')
    expect(cv.version).toBe(1)
    expect(cv.parentId).toBeNull()
    expect(cv.identity.photo).toBeNull()
    expect(cvSchema.safeParse(cv).success).toBe(true)
  })

  it('génère un id différent à chaque appel', () => {
    expect(emptyCV('c1').id).not.toBe(emptyCV('c1').id)
  })
})

describe('cvSchema', () => {
  it('rejette un CV sans identity.lastName', () => {
    const cv = emptyCV('c1')
    const { lastName: _omit, ...identity } = cv.identity
    expect(cvSchema.safeParse({ ...cv, identity }).success).toBe(false)
  })

  it('accepte une expérience en cours (end null) et une photo', () => {
    const cv = emptyCV('c1')
    cv.identity.photo = 'data:image/jpeg;base64,AAAA'
    cv.experiences.push({
      id: 'e1', role: 'Vendeur', company: 'Ets Kone', city: 'Abidjan',
      start: '2022-01', end: null, bullets: ["Accueil de l'équipe"],
    })
    expect(cvSchema.safeParse(cv).success).toBe(true)
  })
})
