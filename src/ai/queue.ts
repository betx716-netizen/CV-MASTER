import { createVersion, getCV, saveCV } from '../store/cvs'
import { db } from '../store/db'
import type { CV } from '../domain/cv'
import { MSG_EXPIRED, sendAi } from './client'
import { mergeParsed } from './merge'
import { emitAiResult } from './events'
import { addAiNotice } from './notices'
import { applyTailor, parseTailorResult, tailorLabel } from '../tailor/apply'

const LABELS = { rephrase: 'Rendu pro (IA)' } as const
const str = (x: unknown) => (typeof x === 'string' ? x : '')

/** Applique un texte reformulé : remplace le texte d'origine où il apparaît, sinon le met en profil. */
function applyRephrase(cv: CV, original: string, text: string): CV {
  const o = original.trim()
  let found = false
  const swap = (s: string) => (o !== '' && s.trim() === o ? ((found = true), text) : s)
  const next: CV = {
    ...cv,
    profile: swap(cv.profile),
    experiences: cv.experiences.map((e) => ({ ...e, role: swap(e.role), bullets: e.bullets.map(swap) })),
  }
  return found ? next : { ...next, profile: text }
}

/** Résultat rephrase/tailor : toujours une NOUVELLE version, l'original reste intact. */
async function saveAsVersion(job: { kind: 'rephrase' | 'tailor_to_offer'; cvId: string; payload: unknown }, result: unknown): Promise<void> {
  const cv = await getCV(job.cvId)
  if (!cv) return
  let changed: CV
  let label: string
  if (job.kind === 'rephrase') {
    const r = (result ?? {}) as Record<string, unknown>
    changed = applyRephrase(cv, str((job.payload as Record<string, unknown> | null)?.text), str(r.text))
    label = LABELS.rephrase
  } else {
    const tailored = parseTailorResult(result)
    if (!tailored) return // réponse inutilisable : rien n'est créé, l'original reste intact
    changed = applyTailor(cv, tailored)
    label = tailorLabel(str((job.payload as Record<string, unknown> | null)?.title))
  }
  const version = await createVersion(changed, label)
  await addAiNotice({ cvId: cv.id, versionId: version.id, label: version.label, at: new Date().toISOString() })
}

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
    if (out.kind === 'failed' && out.message === MSG_EXPIRED) return // abonnement expiré : la demande reste en file
    if (out.kind === 'failed') {
      await db.aiJobs.update(job.id, { status: 'failed' })
      continue
    }
    if (job.kind === 'parse_text' || job.kind === 'parse_image') {
      // Écran ouvert sur ce CV : il fusionne dans son état et sauvegarde lui-même (rien d'écrasé).
      if (!emitAiResult(job.cvId, out.result as Partial<CV>)) {
        const cv = await getCV(job.cvId)
        if (cv) await saveCV({ ...mergeParsed(cv, out.result as Partial<CV>), updatedAt: new Date().toISOString() })
      }
    } else {
      await saveAsVersion({ kind: job.kind, cvId: job.cvId, payload: job.payload }, out.result)
    }
    await db.aiJobs.update(job.id, { status: 'done', result: out.result })
  }
}

/** Vide la file à chaque retour du réseau (et une fois au démarrage). */
export function startQueueAutoFlush(): void {
  window.addEventListener('online', () => void flushQueue())
  if (navigator.onLine) void flushQueue()
}
