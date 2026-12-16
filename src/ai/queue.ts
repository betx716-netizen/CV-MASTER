import { getCV, saveCV } from '../store/cvs'
import { db } from '../store/db'
import type { CV } from '../domain/cv'
import { sendAi } from './client'
import { mergeParsed } from './merge'

let running: Promise<void> | null = null

/** Traite les demandes IA en attente, dans l'ordre. Appelée quand le réseau revient. */
export function flushQueue(): Promise<void> {
  running ??= drain().finally(() => (running = null))
  return running
}

async function drain(): Promise<void> {
  const jobs = await db.aiJobs.where('status').equals('pending').sortBy('createdAt')
  for (const job of jobs) {
    const out = await sendAi(job.kind, job.payload)
    if (out.kind === 'offline' || out.kind === 'quota') return // on réessaiera plus tard
    if (out.kind === 'failed') {
      await db.aiJobs.update(job.id, { status: 'failed' })
      continue
    }
    if (job.kind === 'parse_text' || job.kind === 'parse_image') {
      const cv = await getCV(job.cvId)
      if (cv) await saveCV({ ...mergeParsed(cv, out.result as Partial<CV>), updatedAt: new Date().toISOString() })
    }
    await db.aiJobs.update(job.id, { status: 'done', result: out.result })
  }
}

/** Vide la file à chaque retour du réseau (et une fois au démarrage). */
export function startQueueAutoFlush(): void {
  window.addEventListener('online', () => void flushQueue())
  if (navigator.onLine) void flushQueue()
}
