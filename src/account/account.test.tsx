// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../store/db'
import { AccountProvider, useAccount } from './AccountContext'
import { UsageBadge } from './UsageBadge'
import { advanceServerDate, getAccount, getSubscription } from './subscription'
import { MSG_NO_CYBER } from './session'

const h = vi.hoisted(() => ({
  session: null as unknown,
  signIn: vi.fn(),
  signOut: vi.fn(async () => ({ error: null })),
  cyber: { data: { id: 'c1', name: 'Cyber Test', daily_ai_limit: 30 }, error: null } as { data: unknown; error: unknown },
  sub: { data: { paid_until: '2026-12-31' }, error: null } as { data: unknown; error: unknown },
  today: { data: '2026-12-16', error: null } as { data: unknown; error: unknown },
  admin: false,
}))

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => {
    const query = (table: string) => {
      const q: Record<string, unknown> = {}
      q.select = () => q
      q.limit = () => q
      q.eq = () => q
      q.maybeSingle = async () => (table === 'cybers' ? h.cyber : h.sub)
      return q
    }
    return {
      from: query,
      rpc: async (name: string) => (name === 'is_admin' ? { data: h.admin, error: null } : h.today),
      auth: {
        getSession: async () => ({ data: { session: h.session } }),
        signInWithPassword: h.signIn,
        signOut: h.signOut,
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
  await db.meta.put({ key: 'accountMigrated', value: true })
  h.session = { access_token: 't', user: { id: 'u1', email: 'a@b.ci' } }
  await db.meta.put({ key: 'account', value: { userId: 'u1', email: 'a@b.ci' } })
  h.cyber = { data: { id: 'c1', name: 'Cyber Test', daily_ai_limit: 30 }, error: null }
  h.sub = { data: { paid_until: '2026-12-31' }, error: null }
  h.today = { data: '2026-12-16', error: null }
  h.admin = false
  h.signIn.mockReset()
  h.signOut.mockClear()
  online = true
  vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online)
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-16T10:00:00Z') })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('connexion', () => {
  it('sans session : page de connexion, erreur française si identifiants refusés', async () => {
    h.session = null
    await db.meta.clear()
    h.signIn.mockResolvedValue({ error: { message: 'Invalid login credentials' } })
    mount()
    fireEvent.change(await screen.findByLabelText('E-mail'), { target: { value: 'a@b.ci' } })
    fireEvent.change(screen.getByLabelText('Mot de passe'), { target: { value: 'x' } })
    fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
    expect(await screen.findByText('E-mail ou mot de passe incorrect')).toBeTruthy()
  })
  it('champs vides : message sans appel réseau', async () => {
    h.session = null
    await db.meta.clear()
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
    await advanceServerDate('2026-12-10')
    expect((await getSubscription())?.lastServerDate).toBe('2026-12-16')
    await advanceServerDate('2026-12-17')
    expect((await getSubscription())?.lastServerDate).toBe('2026-12-17')
  })
})

describe('UsageBadge', () => {
  it("affiche « 12/30 aujourd'hui » et se remet à zéro au changement de jour serveur", async () => {
    await db.meta.put({ key: 'subscription', value: { paidUntil: '2026-12-31', lastServerDate: '2026-12-16', cyberName: 'C', dailyLimit: 30 } })
    await db.meta.put({ key: 'aiUsage', value: { used: 12, limit: 30, serverDate: '2026-12-16' } })
    mount()
    await waitFor(() => expect(screen.getByTestId('usage-badge').textContent).toBe("12/30 aujourd'hui"))
    await advanceServerDate('2026-12-17')
    await waitFor(() => expect(screen.getByTestId('usage-badge').textContent).toBe('IA : —/30'))
  })
})

describe('session hors ligne et états de repli', () => {
  it('hors ligne, jeton expiré (getSession → null) mais compte enregistré : appli ouverte, pas la page de connexion', async () => {
    online = false
    h.session = null
    await db.meta.put({ key: 'subscription', value: { paidUntil: '2026-12-14', lastServerDate: '2026-12-15', cyberName: 'C', dailyLimit: 30 } })
    mount()
    expect(await screen.findByText('ia:on grace')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Se connecter' })).toBeNull()
  })
  it('compte sans cyber au démarrage : message, IA coupée', async () => {
    h.cyber = { data: null, error: null }
    mount()
    expect(await screen.findByText(MSG_NO_CYBER)).toBeTruthy()
    expect(screen.getByText('ia:off unknown')).toBeTruthy()
  })
  it("administrateur sans cyber : aucun message d'erreur affiché", async () => {
    h.cyber = { data: null, error: null }
    h.admin = true
    mount()
    expect(await screen.findByText('ia:off unknown')).toBeTruthy()
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByText(MSG_NO_CYBER)).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })
  it('compte sans cyber à la connexion : message sur la page de connexion, déconnecté', async () => {
    await db.meta.clear()
    h.session = null
    h.cyber = { data: null, error: null }
    h.signIn.mockResolvedValue({ data: { user: { id: 'u1', email: 'a@b.ci' } }, error: null })
    mount()
    fireEvent.change(await screen.findByLabelText('E-mail'), { target: { value: 'a@b.ci' } })
    fireEvent.change(screen.getByLabelText('Mot de passe'), { target: { value: 'x' } })
    fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
    expect(await screen.findByText(MSG_NO_CYBER)).toBeTruthy()
    expect(h.signOut).toHaveBeenCalled()
    expect(await getAccount()).toBeNull()
  })
  it("jamais vérifié (hors ligne, pas d'abonnement) : IA coupée, bannière, mais appli utilisable", async () => {
    online = false
    mount()
    expect(await screen.findByText("Connexion requise pour vérifier l'abonnement")).toBeTruthy()
    expect(screen.getByText('ia:off unknown')).toBeTruthy()
  })
  it('déconnexion : compte, abonnement et compteur IA effacés', async () => {
    await db.meta.put({ key: 'aiUsage', value: { used: 5, limit: 30, serverDate: '2026-12-16' } })
    function Out() { return <button onClick={useAccount().logout}>out</button> }
    render(<AccountProvider><Out /></AccountProvider>)
    await waitFor(async () => expect(await getSubscription()).not.toBeNull())
    fireEvent.click(screen.getByText('out'))
    expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeTruthy()
    expect(await getAccount()).toBeNull()
    expect(await getSubscription()).toBeNull()
    expect(await db.meta.get('aiUsage')).toBeUndefined()
  })
  it('une vérification en retard ne fait pas reculer lastServerDate', async () => {
    await db.meta.put({ key: 'subscription', value: { paidUntil: '2026-12-31', lastServerDate: '2026-12-18', cyberName: 'C', dailyLimit: 30 } })
    mount()
    await waitFor(async () => expect((await getSubscription())?.cyberName).toBe('Cyber Test'))
    expect((await getSubscription())?.lastServerDate).toBe('2026-12-18')
  })
  it('déconnexion hors ligne avec jeton expiré, puis redémarrage : page de connexion (pas de reprise de l’ancienne session)', async () => {
    online = false
    h.session = { access_token: 'vieux', user: { id: 'u1', email: 'a@b.ci' } } // session encore dans localStorage
    function Out() { return <button onClick={useAccount().logout}>out</button> }
    const first = render(<AccountProvider><Out /></AccountProvider>)
    await waitFor(() => screen.getByText('out'))
    fireEvent.click(screen.getByText('out'))
    expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeTruthy()
    expect(h.signOut).toHaveBeenCalledWith({ scope: 'local' })
    first.unmount()
    mount() // redémarrage
    expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeTruthy()
    expect(await getAccount()).toBeNull()
  })
  it('en ligne, session refusée par le serveur : compte effacé, connexion demandée avec « Session expirée »', async () => {
    h.today = { data: null, error: { status: 401, code: 'PGRST301', message: 'JWT expired' } }
    mount()
    expect(await screen.findByText('Session expirée, reconnectez-vous')).toBeTruthy()
    expect(await getAccount()).toBeNull()
    expect(screen.getByRole('button', { name: 'Se connecter' })).toBeTruthy()
  })
})
