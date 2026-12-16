// Petit bus d'événements en mémoire entre la file IA et les écrans ouverts.
import type { CV } from '../domain/cv'

/** Renvoie true si l'écran a pris en charge le résultat (sinon la file l'écrit elle-même). */
export type AiResultListener = (parsed: Partial<CV>) => boolean

const resultListeners = new Map<string, Set<AiResultListener>>()
const noticeListeners = new Set<() => void>()

/** Un écran ouvert sur `cvId` reçoit les extractions IA terminées en arrière-plan. */
export function onAiResult(cvId: string, listener: AiResultListener): () => void {
  const set = resultListeners.get(cvId) ?? new Set()
  set.add(listener)
  resultListeners.set(cvId, set)
  return () => {
    set.delete(listener)
    if (set.size === 0) resultListeners.delete(cvId)
  }
}

export function emitAiResult(cvId: string, parsed: Partial<CV>): boolean {
  for (const l of resultListeners.get(cvId) ?? []) if (l(parsed)) return true
  return false
}

export function onAiNotice(listener: () => void): () => void {
  noticeListeners.add(listener)
  return () => noticeListeners.delete(listener)
}

export function emitAiNotice(): void {
  for (const l of noticeListeners) l()
}

const usageListeners = new Set<() => void>()

/** Le décompte IA du jour vient d'être mis à jour (indicateur d'usage). */
export function onAiUsage(listener: () => void): () => void {
  usageListeners.add(listener)
  return () => usageListeners.delete(listener)
}

export function emitAiUsage(): void {
  for (const l of usageListeners) l()
}
