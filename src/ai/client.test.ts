// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyCV } from '../domain/cv'
import { getCV, saveCV } from '../store/cvs'
import { db } from '../store/db'
import { getAiNotices } from './notices'
import { getAiUsage, runAi, setAccessTokenProvider } from './client'
import { saveAccount } from '../account/subscription'
import { flushQueue } from './queue'

const reply = (body: unknown, status = 200) =>
  vi.fn(async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }))
const usage = { used: 3, limit: 30, serverDate: '2026-12-16' }

let online = true
beforeEach(async () => {
  await Promise.all([db.cvs.clear(), db.aiJobs.clear(), db.meta.clear()])
  online = true
  vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online)
  setAccessTokenProvider(async () => 'tok')
  await saveAccount({ userId: 'u', email: 'a@b.c' })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('runAi', () => {
  it('succès : renvoie le résultat, envoie le jeton, mémorise used/limit/serverDate', async () => {
    const f = reply({ ok: true, result: { text: 'Pro' }, ...usage })
    vi.stubGlobal('fetch', f)
    expect(await runAi('rephrase', { text: 'x' }, 'cv1')).toEqual({ kind: 'done', result: { text: 'Pro' } })
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toMatch(/\/functions\/v1\/ai$/)
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok')
    expect(JSON.parse(init.body as string)).toEqual({ action: 'rephrase', input: { text: 'x' } })
    expect(await getAiUsage()).toEqual(usage)
  })

  it('raisons serveur : quota, expired, invalid, ai_error', async () => {
    vi.stubGlobal('fetch', reply({ ok: false, reason: 'quota', ...usage }))
    expect(await runAi('rephrase', { text: 'x' }, 'cv1')).toEqual({ kind: 'quota' })
    vi.stubGlobal('fetch', reply({ ok: false, reason: 'expired', ...usage }))
    expect(await runAi('rephrase', { text: 'x' }, 'cv1')).toEqual({ kind: 'failed', message: 'Abonnement expiré — renouvelez pour utiliser l\'IA' })
    for (const reason of ['invalid', 'ai_error']) {
      vi.stubGlobal('fetch', reply({ ok: false, reason, ...usage }))
      expect(await runAi('rephrase', { text: 'x' }, 'cv1')).toEqual({ kind: 'failed', message: "L'IA n'a pas compris, vérifiez le texte" })
    }
  })

  it('JSON cassé : failed, et le CV reste intact (point d’attention 2)', async () => {
    const cv = emptyCV('c1')
    cv.identity.lastName = 'Kouassi'
    await saveCV(cv)
    vi.stubGlobal('fetch', reply('{"ok": tru'))
    expect(await runAi('parse_text', { text: 'Awa' }, cv.id)).toEqual({ kind: 'failed', message: "L'IA n'a pas compris, vérifiez le texte" })
    expect(await getCV(cv.id)).toEqual(cv)
    expect(await db.aiJobs.count()).toBe(0)
  })

  it('hors ligne : queued et crée un AiJob, sans appel réseau', async () => {
    online = false
    const f = reply({})
    vi.stubGlobal('fetch', f)
    expect(await runAi('parse_text', { text: 'Awa' }, 'cv1')).toEqual({ kind: 'queued' })
    expect(f).not.toHaveBeenCalled()
    const jobs = await db.aiJobs.toArray()
    expect(jobs).toMatchObject([{ kind: 'parse_text', payload: { text: 'Awa' }, cvId: 'cv1', status: 'pending' }])
  })

  it('panne réseau (fetch rejette) : queued', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    expect(await runAi('rephrase', { text: 'x' }, 'cv1')).toEqual({ kind: 'queued' })
    expect(await db.aiJobs.count()).toBe(1)
  })
})

describe('flushQueue', () => {
  it('au retour du réseau : traite la file et fusionne sans écraser la saisie', async () => {
    const cv = emptyCV('c1')
    cv.identity.lastName = 'Kouassi'
    await saveCV(cv)
    online = false
    await runAi('parse_text', { text: 'Awa KOFFI, Abidjan' }, cv.id)
    online = true
    const parsed = { identity: { firstName: 'Awa', lastName: 'KOFFI', title: '', phone: '', email: '', city: 'Abidjan' }, profile: '', experiences: [], education: [], skills: [], languages: [], interests: [] }
    vi.stubGlobal('fetch', reply({ ok: true, result: parsed, ...usage }))
    await flushQueue()
    const [job] = await db.aiJobs.toArray()
    expect(job.status).toBe('done')
    const after = (await getCV(cv.id))!
    expect(after.identity).toMatchObject({ firstName: 'Awa', lastName: 'Kouassi', city: 'Abidjan' })
  })

  it('quota : le travail reste en attente ; IA en échec : failed ; réseau coupé : on s’arrête', async () => {
    online = false
    await runAi('rephrase', { text: 'a' }, 'cv1')
    online = true
    vi.stubGlobal('fetch', reply({ ok: false, reason: 'quota', ...usage }))
    await flushQueue()
    expect((await db.aiJobs.toArray())[0].status).toBe('pending')
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline') }))
    await flushQueue()
    expect((await db.aiJobs.toArray())[0].status).toBe('pending')
    expect(await db.aiJobs.count()).toBe(1) // pas de doublon recréé
    vi.stubGlobal('fetch', reply({ ok: false, reason: 'invalid', ...usage }))
    await flushQueue()
    expect((await db.aiJobs.toArray())[0].status).toBe('failed')
  })
})

describe('flushQueue — rien n’est perdu en silence', () => {
  const pendingJob = async (cvId = 'cv1') => {
    online = false
    await runAi('rephrase', { text: 'a' }, cvId)
    online = true
  }
  const status = async () => (await db.aiJobs.toArray()).map((j) => j.status)

  it('401, 403, 500, 503, réseau coupé, expired, ai_error : la demande reste pending, sans avis', async () => {
    await pendingJob()
    const cases = [
      reply({ error: 'jwt' }, 401),
      reply({}, 403),
      reply('oops', 500),
      reply({ ok: false }, 503),
      vi.fn(async () => { throw new TypeError('x') }),
      reply({ ok: false, reason: 'expired', ...usage }),
      reply({ ok: false, reason: 'ai_error', ...usage }),
    ]
    for (const f of cases) {
      vi.stubGlobal('fetch', f)
      await flushQueue()
      expect(await status()).toEqual(['pending'])
    }
    expect(await getAiNotices()).toEqual([])
  })

  it('après un 401 le vidage s’arrête : les autres demandes ne partent pas', async () => {
    await pendingJob('cv1')
    await pendingJob('cv2')
    const f = reply({}, 401)
    vi.stubGlobal('fetch', f)
    await flushQueue()
    expect(f).toHaveBeenCalledTimes(1)
    expect(await status()).toEqual(['pending', 'pending'])
  })

  it('invalid ou succès illisible : failed + avis français avec le CV, bandeau « Ouvrir le CV »', async () => {
    await pendingJob('cv1')
    await pendingJob('cv2')
    await pendingJob('cv3')
    const f = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: false, reason: 'invalid', ...usage })))
      .mockResolvedValueOnce(new Response('{"ok": tru'))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, result: { text: '' }, ...usage })))
    vi.stubGlobal('fetch', f)
    await flushQueue()
    expect(await status()).toEqual(['failed', 'failed', 'failed'])
    const notices = await getAiNotices()
    // Ordre non garanti entre demandes créées dans la même milliseconde : on vérifie l'ensemble.
    expect(notices.map((n) => n.cvId).sort()).toEqual(['cv1', 'cv2', 'cv3'])
    expect(notices[0].message).toBe("Une demande IA n'a pas pu être traitée — refaites l'import")
  })

  it('déconnecté : aucun envoi, la demande attend', async () => {
    await pendingJob()
    await db.meta.delete('account')
    const f = reply({ ok: true, result: { text: 'x' }, ...usage })
    vi.stubGlobal('fetch', f)
    await flushQueue()
    expect(f).not.toHaveBeenCalled()
    expect(await status()).toEqual(['pending'])
  })
})
