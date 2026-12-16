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

/** Un seul appel au serveur. `offline` = réseau indisponible, à remettre en file. */
export async function sendAi(action: AiAction, input: unknown): Promise<Exclude<AiOutcome, { kind: 'queued' }> | { kind: 'offline' }> {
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
  return { kind: 'failed', message: MSG_NOT_UNDERSTOOD }
}

/** Lance une action IA. Hors ligne ou réseau coupé : la demande part dans la file locale. */
export async function runAi(action: AiAction, input: unknown, cvId: string): Promise<AiOutcome> {
  const out = await sendAi(action, input)
  if (out.kind !== 'offline') return out
  await db.aiJobs.add({ id: crypto.randomUUID(), kind: action, payload: input, cvId, status: 'pending', createdAt: new Date().toISOString() })
  return { kind: 'queued' }
}
