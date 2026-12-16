// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../store/db'
import { AccountProvider, useAccount } from './AccountContext'
import { UsageBadge } from './UsageBadge'
import { getSubscription, noteServerDate } from './subscription'

const h = vi.hoisted(() => ({
  session: null as unknown,
  signIn: vi.fn(),
  signOut: vi.fn(async () => ({ error: null })),
  cyber: { data: { id: 'c1', name: 'Cyber Test', daily_ai_limit: 30 }, error: null } as { data: unknown; error: unknown },
  sub: { data: { paid_until: '2026-12-31' }, error: null } as { data: unknown; error: unknown },
  dateHeader: 'Wed, 16 Dec 2026 10:00:00 GMT',
}))

vi.mock('@supabase/supabase-js', () => ({
  createClient: (_u: string, _k: string, opts: { global: { fetch: typeof fetch } }) => {
    const query = (table: string) => {
      const q: Record<string, unknown> = {}
      q.select = () => q
      q.limit = () => q
      q.eq = () => q
      q.maybeSingle = async () => {
        // simule la réponse HTTP : l'en-tête Date passe par le fetch injecté
        vi.stubGlobal('fetch', async () => new Response('{}', { headers: { Date: h.dateHeader } }))
        await opts.global.fetch('https://x.test')
        return table === 'cybers' ? h.cyber : h.sub
      }
      return q
    }
    return {
      from: query,
      auth: {
        getSession: async () => ({ data: { session: h.session } }),
        signInWithPassword: h.signIn,
        signOut: h.signOut,
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      },
    }
  },
}))

function Probe() {
  const { aiEnabled, status } = useAccount()
  return <p>{`ia:${aiEnabled ? 'on' : 'off'} ${status}`}</p>
}
const mount = () => render(<AccountProvider><Probe /><UsageBadge /></AccountProvider>)

let online = true
beforeEach(async () => {
  await db.meta.clear()
  h.session = { access_token: 't' }
  h.cyber = { data: { id: 'c1', name: 'Cyber Test', daily_ai_limit: 30 }, error: null }
  h.sub = { data: { paid_until: '2026-12-31' }, error: null }
  h.dateHeader = 'Wed, 16 Dec 2026 10:00:00 GMT'
  online = true
  vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online)
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-16T10:00:00Z') })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('connexion', () => {
  it('sans session : page de connexion, erreur française si identifiants refusés', async () => {
    h.session = null
    h.signIn.mockResolvedValue({ error: { message: 'Invalid login credentials' } })
    mount()
    fireEvent.change(await screen.findByLabelText('Email'), { target: { value: 'a@b.ci' } })
    fireEvent.change(screen.getByLabelText('Mot de passe'), { target: { value: 'x' } })
    fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
    expect(await screen.findByText('Email ou mot de passe incorrect')).toBeTruthy()
  })
  it('champs vides : message sans appel réseau', async () => {
    h.session = null
    h.signIn.mockClear()
    mount()
    fireEvent.click(await screen.findByRole('button', { name: 'Se connecter' }))
    expect(await screen.findByText('Entrez votre email et votre mot de passe')).toBeTruthy()
    expect(h.signIn).not.toHaveBeenCalled()
  })
})

describe('abonnement', () => {
  it('en ligne : lit cyber + abonnement, enregistre db.meta, IA active', async () => {
    mount()
    expect(await screen.findByText('ia:on active')).toBeTruthy()
    await waitFor(async () => {
      expect(await getSubscription()).toEqual({ paidUntil: '2026-12-31', lastServerDate: '2026-12-16', cyberName: 'Cyber Test', dailyLimit: 30 })
    })
    expect(screen.getByTestId('usage-badge').textContent).toBe('IA : —/30')
  })
  it('expiré (vérifié en ligne) : bannière sans lien, IA coupée', async () => {
    h.sub = { data: { paid_until: '2026-12-01' }, error: null }
    mount()
    expect(await screen.findByText('Abonnement expiré — contactez votre fournisseur pour le renouveler')).toBeTruthy()
    expect(screen.getByText('ia:off expired')).toBeTruthy()
    expect(screen.queryByRole('link')).toBeNull()
  })
  it('hors ligne avec session : appli ouverte, bannière de grâce', async () => {
    online = false
    await db.meta.put({ key: 'subscription', value: { paidUntil: '2026-12-14', lastServerDate: '2026-12-15', cyberName: 'C', dailyLimit: 30 } })
    mount()
    expect(await screen.findByText('Hors connexion — abonnement à vérifier sous 2 jour(s)')).toBeTruthy()
    expect(screen.getByText('ia:on grace')).toBeTruthy()
  })
  it('hors ligne, grâce dépassée → expiré', async () => {
    online = false
    await db.meta.put({ key: 'subscription', value: { paidUntil: '2026-12-01', lastServerDate: '2026-12-10', cyberName: 'C', dailyLimit: 30 } })
    mount()
    expect(await screen.findByText('ia:off expired')).toBeTruthy()
  })
  it('horloge reculée : expiré même avec un abonnement payé', async () => {
    online = false
    await db.meta.put({ key: 'subscription', value: { paidUntil: '2027-12-01', lastServerDate: '2026-12-20', cyberName: 'C', dailyLimit: 30 } })
    mount()
    expect(await screen.findByText('ia:off expired')).toBeTruthy()
  })
  it('la date serveur ne recule jamais', async () => {
    await db.meta.put({ key: 'subscription', value: { paidUntil: '2026-12-31', lastServerDate: '2026-12-16', cyberName: 'C', dailyLimit: 30 } })
    await noteServerDate('2026-12-10')
    expect((await getSubscription())?.lastServerDate).toBe('2026-12-16')
    await noteServerDate('2026-12-17')
    expect((await getSubscription())?.lastServerDate).toBe('2026-12-17')
  })
})

describe('UsageBadge', () => {
  it("affiche « 12/30 aujourd'hui » et se remet à zéro au changement de jour serveur", async () => {
    await db.meta.put({ key: 'subscription', value: { paidUntil: '2026-12-31', lastServerDate: '2026-12-16', cyberName: 'C', dailyLimit: 30 } })
    await db.meta.put({ key: 'aiUsage', value: { used: 12, limit: 30, serverDate: '2026-12-16' } })
    mount()
    await waitFor(() => expect(screen.getByTestId('usage-badge').textContent).toBe("12/30 aujourd'hui"))
    await noteServerDate('2026-12-17')
    await waitFor(() => expect(screen.getByTestId('usage-badge').textContent).toBe('IA : —/30'))
  })
})
