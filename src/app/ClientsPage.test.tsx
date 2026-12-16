// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createClient } from '../store/clients'
import { getCV } from '../store/cvs'
import { db } from '../store/db'
import { ClientsPage } from './ClientsPage'

afterEach(cleanup)
beforeEach(async () => {
  await db.clients.clear()
  await db.cvs.clear()
})

describe('ClientsPage', () => {
  it('recherche par nom ou téléphone', async () => {
    await createClient({ fullName: 'Awa Koné', phone: '07 07 07 07 07' })
    await createClient({ fullName: 'Yao Kouassi', phone: '05 11 22 33 44' })
    render(<ClientsPage onOpenCv={() => {}} />)
    await screen.findByText('Yao Kouassi')
    fireEvent.change(screen.getByLabelText('Rechercher un client'), { target: { value: 'kone' } })
    await waitFor(() => expect(screen.queryByText('Yao Kouassi')).toBeNull())
    expect(screen.getByText('Awa Koné')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Rechercher un client'), { target: { value: '0511' } })
    await screen.findByText('Yao Kouassi')
  })

  it('nouveau client : crée le client et un CV vide, puis l’ouvre', async () => {
    const onOpenCv = vi.fn()
    render(<ClientsPage onOpenCv={onOpenCv} />)
    fireEvent.click(screen.getByRole('button', { name: /nouveau client/i }))
    fireEvent.change(screen.getByLabelText('Nom complet'), { target: { value: 'Awa Koné' } })
    fireEvent.change(screen.getByLabelText('Téléphone'), { target: { value: '0707' } })
    fireEvent.click(screen.getByRole('button', { name: /créer et ouvrir/i }))
    await waitFor(() => expect(onOpenCv).toHaveBeenCalledOnce())
    const cv = await getCV(onOpenCv.mock.calls[0][0])
    expect(cv?.identity).toMatchObject({ firstName: 'Awa', lastName: 'Koné', phone: '0707' })
    expect((await db.clients.toArray())[0].fullName).toBe('Awa Koné')
  })
})
