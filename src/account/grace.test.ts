import { describe, expect, it } from 'vitest'
import { graceDaysLeft, graceStatus } from './grace'

const at = (d: string) => new Date(`${d}T10:00:00Z`)

describe('graceStatus', () => {
  it('actif tant que paidUntil >= aujourd’hui', () => {
    expect(graceStatus('2026-12-16', '2026-12-16', at('2026-12-16'))).toBe('active')
    expect(graceStatus('2026-12-16', '2027-01-31', at('2026-12-17'))).toBe('active')
  })
  it('paidUntil dépassé, moins de 3 jours depuis lastServerDate → grâce', () => {
    expect(graceStatus('2026-12-14', '2026-12-13', at('2026-12-14'))).toBe('grace')
    expect(graceStatus('2026-12-14', '2026-12-13', at('2026-12-16'))).toBe('grace')
  })
  it('4 jours depuis lastServerDate → expiré', () => {
    expect(graceStatus('2026-12-12', '2026-12-11', at('2026-12-16'))).toBe('expired')
  })
  it('horloge locale antérieure à lastServerDate → expiré (horloge reculée)', () => {
    expect(graceStatus('2026-12-16', '2026-12-10', at('2026-12-15'))).toBe('expired')
    expect(graceStatus('2026-12-16', '2027-12-10', at('2026-12-01'))).toBe('expired')
  })
  it('dates illisibles → expiré', () => {
    expect(graceStatus('', '2026-12-10', at('2026-12-16'))).toBe('expired')
  })
})

describe('graceDaysLeft', () => {
  it('compte les jours restants', () => {
    expect(graceDaysLeft('2026-12-14', at('2026-12-14'))).toBe(3)
    expect(graceDaysLeft('2026-12-14', at('2026-12-16'))).toBe(1)
    expect(graceDaysLeft('2026-12-14', at('2026-12-20'))).toBe(0)
  })
})
