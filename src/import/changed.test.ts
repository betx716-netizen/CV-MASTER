import { describe, expect, it } from 'vitest'
import { emptyCV } from '../domain/cv'
import { changedValues } from './changed'

describe('changedValues', () => {
  it('ne liste que les valeurs ajoutées', () => {
    const before = emptyCV('c')
    before.identity.firstName = 'Awa'
    const after = structuredClone(before)
    after.identity.lastName = 'Koné'
    after.skills = ['Excel']
    after.experiences = [{ id: 'e', role: 'Comptable', company: 'BLS', city: '', start: '2024', end: null, bullets: ['Factures'] }]
    expect(changedValues(before, after).sort()).toEqual(['2024', 'BLS', 'Comptable', 'Excel', 'Factures', 'Koné'])
  })
})
