import type { AiAction } from '../domain/ai'
import { advanceServerDate } from '../account/subscription'
import { db } from '../store/db'
import { emitAiUsage } from './events'

export type AiOutcome =
  | { kind: 'done'; result: unknown }
  | { kind: 'queued' }
  | { kind: 'quota' }
  | { kind: 'failed'; message: string }

export type AiUsage = { used: number; limit: number; serverDate: string }

export const MSG_NOT_UNDERSTOOD = "L'IA n'a pas compris, vérifiez le texte"
export const MSG_AUTH = 'Session expirée, reconnectez-vous'
export const MSG_EXPIRED = "Abonnement expiré — renouvelez pour utiliser l'IA"

let getAccessToken: () => Promise<string | null> = async () => null

/** Branché par l'authentification (tâche 11) : renvoie le jeton de session Supabase. */
export function setAccessTokenProvider(fn: () => Promise<string | null>): void {
  getAccessToken = fn
}

const endpoint = () => `${import.meta.env.VITE_SUPABASE_URL ?? ''}/functions/v1/ai`

/** Dernier décompte reçu du serveur (lu par l'indicateur d'usage). */
export async function getAiUsage(): Promise<AiUsage | null> {
  return ((await db.meta.get('aiUsage'))?.value as AiUsage | undefined) ?? null
}

/**
 * Un seul appel au serveur. Sont à remettre en file (la demande reste `pending`) :
 * `offline` (réseau coupé, 5xx), `auth` (401/403 : session à rafraîchir), `retry` (panne IA passagère).
 * `failed` = définitif (requête invalide, réponse illisible).
 */
export type SendOutcome = Exclude<AiOutcome, { kind: 'queued' }> | { kind: 'offline' } | { kind: 'auth' } | { kind: 'retry'; message: string }

export async function sendAi(action: AiAction, input: unknown): Promise<SendOutcome> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { kind: 'offline' }
  let res: Response
  try {
    const token = await getAccessToken()
    res = await fetch(endpoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ action, input }),
    })
  } catch {
    return { kind: 'offline' }
  }
  if (res.status === 401 || res.status === 403) return { kind: 'auth' }
  if (res.status >= 500) return { kind: 'offline' }
  let body: Record<string, unknown>
  try {
    body = await res.json()
  } catch {
    return { kind: 'failed', message: MSG_NOT_UNDERSTOOD }
  }
  if (typeof body?.used === 'number' && typeof body.limit === 'number' && typeof body.serverDate === 'string') {
    await db.meta.put({ key: 'aiUsage', value: { used: body.used, limit: body.limit, serverDate: body.serverDate } })
    await advanceServerDate(body.serverDate)
    emitAiUsage()
  }
  if (body?.ok === true && 'result' in body) return { kind: 'done', result: body.result }
  if (body?.reason === 'quota') return { kind: 'quota' }
  if (body?.reason === 'expired') return { kind: 'failed', message: MSG_EXPIRED }
  if (body?.reason === 'ai_error') return { kind: 'retry', message: MSG_NOT_UNDERSTOOD }
  return { kind: 'failed', message: MSG_NOT_UNDERSTOOD }
}

/** Lance une action IA. Hors ligne ou réseau coupé : la demande part dans la file locale. */
export async function runAi(action: AiAction, input: unknown, cvId: string): Promise<AiOutcome> {
  const out = await sendAi(action, input)
  if (out.kind === 'auth') return { kind: 'failed', message: MSG_AUTH }
  if (out.kind === 'retry') return { kind: 'failed', message: out.message }
  if (out.kind !== 'offline') return out
  await db.aiJobs.add({ id: crypto.randomUUID(), kind: action, payload: input, cvId, status: 'pending', createdAt: new Date().toISOString() })
  return { kind: 'queued' }
}
