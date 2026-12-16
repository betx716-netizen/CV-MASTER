import { db } from '../store/db'
import { emitAiNotice } from './events'

export type AiNotice = { cvId: string; versionId: string; label: string; at: string; /** Présent : demande IA perdue (échec définitif), message à afficher. */ message?: string }

export async function getAiNotices(): Promise<AiNotice[]> {
  return ((await db.meta.get('aiNotices'))?.value as AiNotice[] | undefined) ?? []
}

export async function addAiNotice(n: AiNotice): Promise<void> {
  await db.transaction('rw', db.meta, async () => {
    await db.meta.put({ key: 'aiNotices', value: [...(await getAiNotices()), n] })
  })
  emitAiNotice()
}

export async function dismissAiNotice(versionId: string): Promise<void> {
  await db.transaction('rw', db.meta, async () => {
    await db.meta.put({ key: 'aiNotices', value: (await getAiNotices()).filter((n) => n.versionId !== versionId) })
  })
  emitAiNotice()
}
