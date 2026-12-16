import { describe, expect, it } from 'vitest'
import { emptyCV } from '../domain/cv'
import { changedPaths } from './changed'

describe('changedPaths', () => {
  it('ne liste que les champs ajoutés ou modifiés, par chemin', () => {
    const before = emptyCV('c')
    before.identity.firstName = 'Awa'
    const after = structuredClone(before)
    after.identity.lastName = 'Koné'
    after.skills = ['Excel']
    after.experiences = [{ id: 'e1', role: 'Comptable', company: 'BLS', city: '', start: '2024', end: null, bullets: ['Factures', 'Caisse'] }]
    expect(changedPaths(before, after).sort()).toEqual(
      ['experiences.e1.bullets', 'experiences.e1.company', 'experiences.e1.role', 'experiences.e1.start', 'identity.lastName', 'skills.0'].sort(),
    )
  })
})
