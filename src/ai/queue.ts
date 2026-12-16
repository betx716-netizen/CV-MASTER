import { getAccount } from '../account/subscription'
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
async function saveAsVersion(job: { kind: 'rephrase' | 'tailor_to_offer'; cvId: string; payload: unknown }, result: unknown): Promise<boolean> {
  const payload = (job.payload ?? {}) as Record<string, unknown>
  const text = str(((result ?? {}) as Record<string, unknown>).text)
  const tailored = job.kind === 'tailor_to_offer' ? parseTailorResult(result) : null
  if (job.kind === 'rephrase' ? !text : !tailored) return false // réponse inutilisable : rien n'est créé, l'original reste intact
  const cv = await getCV(job.cvId)
  if (!cv) return true // CV supprimé entre-temps : rien à faire
  const changed = tailored ? applyTailor(cv, tailored) : applyRephrase(cv, str(payload.text), text)
  const label = tailored ? tailorLabel(str(payload.title)) : LABELS.rephrase
  const version = await createVersion(changed, label)
  await addAiNotice({ cvId: cv.id, versionId: version.id, label: version.label, at: new Date().toISOString() })
  return true
}

export const MSG_JOB_LOST = "Une demande IA n'a pas pu être traitée — refaites l'import"

/** Échec définitif : la demande sort de la file et l'opérateur en est prévenu. */
async function markFailed(job: { id: string; cvId: string }): Promise<void> {
  await db.aiJobs.update(job.id, { status: 'failed' })
  await addAiNotice({ cvId: job.cvId, versionId: `failed-${job.id}`, label: '', at: new Date().toISOString(), message: MSG_JOB_LOST })
}

let running: Promise<void> | null = null

/** Traite les demandes IA en attente, dans l'ordre. Appelée quand le réseau revient. */
export function flushQueue(): Promise<void> {
  running ??= drain().finally(() => (running = null))
  return running
}

async function drain(): Promise<void> {
  if (!(await getAccount())) return // déconnecté : les demandes attendent la prochaine connexion
  const jobs = await db.aiJobs.where('status').equals('pending').sortBy('createdAt')
  for (const job of jobs) {
    const out = await sendAi(job.kind, job.payload)
    // Réseau, 5xx, session à rafraîchir (401), quota : on s'arrête, tout reste `pending`.
    if (out.kind === 'offline' || out.kind === 'auth' || out.kind === 'quota') return
    if (out.kind === 'failed' && out.message === MSG_EXPIRED) return // abonnement expiré : la demande reste en file
    if (out.kind === 'retry') continue // panne IA passagère : reste `pending`, réessayée au prochain vidage
    if (out.kind === 'failed') {
      await markFailed(job)
      continue
    }
    if (job.kind === 'parse_text' || job.kind === 'parse_image') {
      // Écran ouvert sur ce CV : il fusionne dans son état et sauvegarde lui-même (rien d'écrasé).
      if (!out.result || typeof out.result !== 'object') {
        await markFailed(job)
        continue
      }
      if (!emitAiResult(job.cvId, out.result as Partial<CV>)) {
        const cv = await getCV(job.cvId)
        if (cv) await saveCV({ ...mergeParsed(cv, out.result as Partial<CV>), updatedAt: new Date().toISOString() })
      }
    } else {
      if (!(await saveAsVersion({ kind: job.kind, cvId: job.cvId, payload: job.payload }, out.result))) {
        await markFailed(job)
        continue
      }
    }
    await db.aiJobs.update(job.id, { status: 'done', result: out.result })
  }
}
