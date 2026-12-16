// Logique pure de l'Edge Function /ai : aucune API Deno, testable sous Vitest.

// Copie de l'union de src/domain/ai.ts (Deno ne peut pas importer src/).
// quota.test.ts vérifie à la compilation que les deux restent identiques.
export type AiAction = 'parse_text' | 'parse_image' | 'rephrase' | 'tailor_to_offer'
export const AI_ACTIONS: readonly AiAction[] = ['parse_text', 'parse_image', 'rephrase', 'tailor_to_offer']

export type AiRequest = { action: AiAction; input: unknown }
export type RejectReason = 'quota' | 'expired' | 'invalid'
export type AiResponse =
  | { ok: true; result: unknown; used: number; limit: number; serverDate: string }
  | { ok: false; reason: RejectReason; used: number; limit: number; serverDate: string }

export function parseAiRequest(body: unknown): AiRequest | null {
  if (typeof body !== 'object' || body === null) return null
  const { action, input } = body as Record<string, unknown>
  if (!AI_ACTIONS.includes(action as AiAction) || input === undefined) return null
  return { action: action as AiAction, input }
}

/** Jour courant au format YYYY-MM-DD en UTC (heure d'Abidjan). */
export function todayUtc(now: Date): string {
  return now.toISOString().slice(0, 10)
}

/** Abonnement valide si paid_until >= aujourd'hui ; sinon refus sans décompte. */
export function decide(s: { paidUntil: string | null; today: string }): { kind: 'consume' } | { kind: 'reject'; reason: 'expired' } {
  if (s.paidUntil === null || s.paidUntil < s.today) return { kind: 'reject', reason: 'expired' }
  return { kind: 'consume' }
}

export type QuotaResult = { ok: boolean; used: number; limit: number }

export function rejected(reason: RejectReason, q: { used: number; limit: number }, serverDate: string): AiResponse {
  return { ok: false, reason, used: q.used, limit: q.limit, serverDate }
}

export function accepted(result: unknown, q: QuotaResult, serverDate: string): AiResponse {
  return { ok: true, result, used: q.used, limit: q.limit, serverDate }
}
