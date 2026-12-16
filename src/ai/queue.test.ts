// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyCV } from '../domain/cv'
import { getCV, listVersions, saveCV } from '../store/cvs'
import { db } from '../store/db'
import { saveAccount } from '../account/subscription'
import { runAi } from './client'
import { onAiResult } from './events'
import { getAiNotices } from './notices'
import { flushQueue } from './queue'

const usage = { used: 1, limit: 30, serverDate: '2026-12-16' }
const ok = (result: unknown) => vi.fn(async () => new Response(JSON.stringify({ ok: true, result, ...usage })))
let online = true

beforeEach(async () => {
  await Promise.all([db.cvs.clear(), db.aiJobs.clear(), db.meta.clear()])
  online = true
  vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online)
  await saveAccount({ userId: 'u', email: 'a@b.c' })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function queued(action: 'rephrase' | 'tailor_to_offer' | 'parse_text', input: unknown, cvId: string) {
  online = false
  await runAi(action, input, cvId)
  online = true
}

describe('flushQueue — résultats rephrase / tailor', () => {
  it('rephrase : nouvelle version « Rendu pro (IA) », original intact, avis enregistré', async () => {
    const cv = emptyCV('c1')
    cv.experiences = [{ id: 'e1', role: 'Caissière', company: 'Prosuma', city: '', start: '2019', end: null, bullets: ['je tient la caisse'] }]
    await saveCV(cv)
    await queued('rephrase', { text: 'je tient la caisse' }, cv.id)
    vi.stubGlobal('fetch', ok({ text: 'Tenue rigoureuse de la caisse' }))
    await flushQueue()
    expect(await getCV(cv.id)).toEqual(cv)
    const [, v2] = await listVersions('c1')
    expect(v2).toMatchObject({ label: 'Rendu pro (IA)', parentId: cv.id })
    expect(v2.experiences[0].bullets).toEqual(['Tenue rigoureuse de la caisse'])
    expect(await getAiNotices()).toMatchObject([{ cvId: cv.id, versionId: v2.id, label: 'Rendu pro (IA)' }])
  })

  it('tailor_to_offer : nouvelle version « Adapté (IA) » avec profil et compétences', async () => {
    const cv = emptyCV('c1')
    cv.skills = ['Excel', 'Accueil']
    await saveCV(cv)
    await queued('tailor_to_offer', { cv, offer: 'Caissière' }, cv.id)
    vi.stubGlobal('fetch', ok({ keywords: ['Accueil'], cv: { profile: 'Caissière fiable', skills: ['Accueil'] } }))
    await flushQueue()
    const [v1, v2] = await listVersions('c1')
    expect(v1.skills).toEqual(['Excel', 'Accueil'])
    expect(v2).toMatchObject({ label: 'Adapté (IA)', profile: 'Caissière fiable', skills: ['Accueil', 'Excel'] })
  })

  it('tailor_to_offer : le titre de l’offre donne le libellé « Adapté : titre »', async () => {
    const cv = emptyCV('c1')
    cv.skills = ['Excel']
    await saveCV(cv)
    await queued('tailor_to_offer', { cv, offer: 'Caissière', title: 'Caissière Prosuma' }, cv.id)
    vi.stubGlobal('fetch', ok({ keywords: ['Caissière'], cv: { profile: 'p', skills: ['Excel'] } }))
    await flushQueue()
    expect((await listVersions('c1'))[1].label).toBe('Adapté : Caissière Prosuma')
  })
})

describe('flushQueue — extraction et écran ouvert', () => {
  it('un écran ouvert reçoit le résultat ; la file n’écrit pas le CV', async () => {
    const cv = emptyCV('c1')
    await saveCV(cv)
    await queued('parse_text', { text: 'Awa' }, cv.id)
    const got: unknown[] = []
    const off = onAiResult(cv.id, (p) => (got.push(p), true))
    vi.stubGlobal('fetch', ok({ identity: { firstName: 'Awa' } }))
    await flushQueue()
    off()
    expect(got).toEqual([{ identity: { firstName: 'Awa' } }])
    expect(await getCV(cv.id)).toEqual(cv)
  })
})
