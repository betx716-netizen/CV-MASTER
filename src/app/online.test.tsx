// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveAccount } from '../account/subscription'
import { db } from '../store/db'

const flushQueue = vi.fn(async () => {})
vi.mock('../ai/queue', () => ({ flushQueue: () => flushQueue() }))

let online = true
const setOnline = (v: boolean) => {
  online = v
  window.dispatchEvent(new Event(v ? 'online' : 'offline'))
}
const job = () => db.aiJobs.add({ id: crypto.randomUUID(), kind: 'parse_text', payload: {}, cvId: 'c1', status: 'pending', createdAt: new Date().toISOString() })

async function load() {
  vi.resetModules() // état du module (démarrage déjà traité) remis à zéro
  return (await import('./online')).useOnline
}

beforeEach(async () => {
  await db.aiJobs.clear()
  await db.meta.clear()
  await saveAccount({ userId: 'u', email: 'a@b.c' })
  flushQueue.mockClear()
  online = true
  vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online)
  vi.useFakeTimers({ shouldAdvanceTime: true })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('useOnline', () => {
  it('suit navigator.onLine et les évènements online/offline', async () => {
    const useOnline = await load()
    const { result } = renderHook(() => useOnline())
    expect(result.current).toBe(true)
    act(() => setOnline(false))
    expect(result.current).toBe(false)
    act(() => setOnline(true))
    expect(result.current).toBe(true)
  })

  it('au retour du réseau, vide la file une seule fois (même avec des évènements en rafale)', async () => {
    const useOnline = await load()
    online = false
    renderHook(() => useOnline())
    renderHook(() => useOnline()) // deux composants qui l’utilisent : toujours un seul vidage
    act(() => {
      setOnline(true)
      setOnline(false)
      setOnline(true)
    })
    expect(flushQueue).not.toHaveBeenCalled() // anti-rebond
    await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(flushQueue).toHaveBeenCalledTimes(1)
  })

  it('hors ligne, ne vide rien', async () => {
    const useOnline = await load()
    renderHook(() => useOnline())
    act(() => setOnline(false))
    await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(flushQueue).not.toHaveBeenCalled()
  })

  it('au démarrage en ligne avec des demandes en attente : vide la file', async () => {
    await job()
    const useOnline = await load()
    renderHook(() => useOnline())
    await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(flushQueue).toHaveBeenCalledTimes(1)
  })

  it('au démarrage sans demande en attente, ou hors ligne : rien à vider', async () => {
    let useOnline = await load()
    renderHook(() => useOnline())
    await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(flushQueue).not.toHaveBeenCalled()
    cleanup()
    await job()
    online = false
    useOnline = await load()
    renderHook(() => useOnline())
    await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(flushQueue).not.toHaveBeenCalled()
  })

  it('déconnecté au démarrage : pas de vidage, mais réessai au montage suivant (après connexion)', async () => {
    await job()
    await db.meta.clear()
    const useOnline = await load()
    renderHook(() => useOnline())
    await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(flushQueue).not.toHaveBeenCalled()
    cleanup()
    await saveAccount({ userId: 'u', email: 'a@b.c' })
    renderHook(() => useOnline())
    await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(flushQueue).toHaveBeenCalledTimes(1)
  })

  it('démarré hors ligne : le retour du réseau vide la file', async () => {
    await job()
    online = false
    const useOnline = await load()
    renderHook(() => useOnline())
    await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(flushQueue).not.toHaveBeenCalled()
    act(() => setOnline(true))
    await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(flushQueue).toHaveBeenCalledTimes(1)
  })

  it("attend la fin de la vérification d'abonnement lancée au même retour du réseau", async () => {
    const useOnline = await load()
    const { setPendingCheck } = await import('../account/checkGate') // même instance de module que online.ts
    online = false
    renderHook(() => useOnline())
    let done!: () => void
    setPendingCheck(new Promise<void>((r) => (done = r)))
    act(() => setOnline(true))
    await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(flushQueue).not.toHaveBeenCalled()
    await act(async () => done())
    await act(() => vi.advanceTimersByTimeAsync(10))
    expect(flushQueue).toHaveBeenCalledTimes(1)
  })
})
