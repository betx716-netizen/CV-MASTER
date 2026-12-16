import { describe, expect, it } from 'vitest'
import { AI_ACTIONS, decide, parseAiRequest, todayUtc } from './quota'
import type { AiAction as AppAiAction } from '../../../src/domain/ai'
import type { AiAction as FnAiAction } from './quota'

// Garde-fou : l'union copiée côté Deno doit rester identique à celle de l'appli.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false
const sameAction: Same<AppAiAction, FnAiAction> = true

describe('parseAiRequest', () => {
  it('accepte les 4 actions', () => {
    expect(sameAction).toBe(true)
    expect([...AI_ACTIONS].sort()).toEqual(['parse_image', 'parse_text', 'rephrase', 'tailor_to_offer'])
    for (const action of AI_ACTIONS) expect(parseAiRequest({ action, input: 'x' })).toEqual({ action, input: 'x' })
  })
  it('refuse action inconnue, corps non objet, input absent', () => {
    expect(parseAiRequest({ action: 'delete_all', input: 1 })).toBeNull()
    expect(parseAiRequest('nope')).toBeNull()
    expect(parseAiRequest(null)).toBeNull()
    expect(parseAiRequest({ action: 'rephrase' })).toBeNull()
  })
})

describe('todayUtc', () => {
  it('donne le jour UTC (heure d’Abidjan)', () => {
    expect(todayUtc(new Date('2026-12-16T23:59:59Z'))).toBe('2026-12-16')
    expect(todayUtc(new Date('2026-12-17T00:00:00Z'))).toBe('2026-12-17')
  })
})

describe('decide', () => {
  const today = '2026-12-16'
  it('abonnement expiré → expired, sans décompter', () => {
    expect(decide({ paidUntil: '2026-12-15', today })).toEqual({ kind: 'reject', reason: 'expired' })
    expect(decide({ paidUntil: null, today })).toEqual({ kind: 'reject', reason: 'expired' })
  })
  it('payé jusqu’à aujourd’hui inclus → consommer', () => {
    expect(decide({ paidUntil: today, today })).toEqual({ kind: 'consume' })
  })
})

describe('formes de réponse', () => {
  it('accepted / rejected suivent le contrat', async () => {
    const { accepted, rejected } = await import('./quota')
    expect(accepted({ a: 1 }, { ok: true, used: 3, limit: 30 }, '2026-12-16')).toEqual({ ok: true, result: { a: 1 }, used: 3, limit: 30, serverDate: '2026-12-16' })
    expect(rejected('quota', { used: 30, limit: 30 }, '2026-12-16')).toEqual({ ok: false, reason: 'quota', used: 30, limit: 30, serverDate: '2026-12-16' })
  })
})

describe('runAfterConsume', () => {
  const quota = { ok: true, used: 5, limit: 30 }
  it('succès : résultat, pas de remboursement', async () => {
    const { runAfterConsume } = await import('./quota')
    let refunds = 0
    const r = await runAfterConsume({ quota, serverDate: 'd', call: async () => 'R', refund: async () => { refunds++; return null } })
    expect(r).toEqual({ ok: true, result: 'R', used: 5, limit: 30, serverDate: 'd' })
    expect(refunds).toBe(0)
  })
  it('échec IA : rembourse et renvoie ai_error avec le compte après remboursement', async () => {
    const { runAfterConsume } = await import('./quota')
    let refunds = 0
    const r = await runAfterConsume({ quota, serverDate: 'd', call: async () => { throw new Error('boom') }, refund: async () => { refunds++; return { used: 4, limit: 30 } } })
    expect(refunds).toBe(1)
    expect(r).toEqual({ ok: false, reason: 'ai_error', used: 4, limit: 30, serverDate: 'd' })
  })
  it('échec IA et remboursement en échec : ai_error quand même, sans lever', async () => {
    const { runAfterConsume } = await import('./quota')
    const r = await runAfterConsume({ quota, serverDate: 'd', call: async () => { throw new Error('boom') }, refund: async () => { throw new Error('db') } })
    expect(r).toEqual({ ok: false, reason: 'ai_error', used: 5, limit: 30, serverDate: 'd' })
  })
})
