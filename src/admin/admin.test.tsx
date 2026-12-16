// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({
  isAdmin: true,
  rows: [{ id: 'c1', name: 'Cyber A', owner_email: 'a@x.ci', paid_until: '2026-12-31', daily_ai_limit: 30, used_today: 4 }],
  extend: vi.fn(async () => {}),
  limit: vi.fn(async () => {}),
  create: vi.fn(async () => {}),
}))
vi.mock('./adminApi', () => ({
  fetchIsAdmin: async () => h.isAdmin,
  listCybers: async () => h.rows,
  extendCyber: h.extend,
  setCyberLimit: h.limit,
  createCyber: h.create,
}))
vi.mock('../account/AccountContext', () => ({ useAccount: () => ({ isAdmin: h.isAdmin }) }))

import { AdminPage } from './AdminPage'

beforeEach(() => { h.isAdmin = true; h.extend.mockClear(); h.limit.mockClear(); h.create.mockClear() })
afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('AdminPage', () => {
  it('non-admin : accès refusé, aucune liste, aucun appel', async () => {
    h.isAdmin = false
    render(<AdminPage onBack={() => {}} />)
    expect(screen.getByText("Accès réservé à l'administrateur")).toBeTruthy()
    expect(screen.queryByText('Cyber A')).toBeNull()
  })
  it('liste le cyber avec date, usage du jour, et « +1 mois » prolonge', async () => {
    render(<AdminPage onBack={() => {}} />)
    expect(await screen.findByText('Cyber A')).toBeTruthy()
    expect(screen.getByText('31/12/2026')).toBeTruthy()
    expect(screen.getByText('4/30')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '+1 mois pour Cyber A' }))
    await waitFor(() => expect(h.extend).toHaveBeenCalledWith('c1', 1))
  })
  it('« Limite » demande un nombre, refuse l’invalide, envoie le valide', async () => {
    render(<AdminPage onBack={() => {}} />)
    await screen.findByText('Cyber A')
    const prompt = vi.spyOn(window, 'prompt')
    prompt.mockReturnValueOnce('abc')
    fireEvent.click(screen.getByRole('button', { name: 'Limite pour Cyber A' }))
    expect(await screen.findByText(/Limite invalide/)).toBeTruthy()
    expect(h.limit).not.toHaveBeenCalled()
    prompt.mockReturnValueOnce('1001')
    fireEvent.click(screen.getByRole('button', { name: 'Limite pour Cyber A' }))
    expect(h.limit).not.toHaveBeenCalled()
    prompt.mockReturnValueOnce('50')
    fireEvent.click(screen.getByRole('button', { name: 'Limite pour Cyber A' }))
    await waitFor(() => expect(h.limit).toHaveBeenCalledWith('c1', 50))
  })
  it('« Nouveau cyber » envoie nom et email, affiche l’erreur serveur', async () => {
    render(<AdminPage onBack={() => {}} />)
    await screen.findByText('Cyber A')
    fireEvent.click(screen.getByRole('button', { name: 'Nouveau cyber' }))
    fireEvent.change(screen.getByLabelText('Nom du cyber'), { target: { value: 'Cyber B' } })
    fireEvent.change(screen.getByLabelText('E-mail de connexion'), { target: { value: 'b@x.ci' } })
    h.create.mockRejectedValueOnce(new Error('Compte introuvable : créez d\'abord l\'utilisateur dans Supabase'))
    fireEvent.click(screen.getByRole('button', { name: 'Créer' }))
    expect(await screen.findByText(/Compte introuvable/)).toBeTruthy()
    expect(h.create).toHaveBeenCalledWith('Cyber B', 'b@x.ci')
  })
})
