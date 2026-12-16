// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../store/db'
import { AiNotices } from './AiNotices'
import { addAiNotice, getAiNotices } from './notices'

afterEach(cleanup)
beforeEach(() => db.meta.clear())

describe('AiNotices', () => {
  it('affiche le bandeau, « Ouvrir » ouvre la version, « Fermer » le retire', async () => {
    const onOpen = vi.fn()
    render(<AiNotices onOpen={onOpen} />)
    await addAiNotice({ cvId: 'a', versionId: 'v2', label: 'Rendu pro (IA)', at: 'x' })
    await screen.findByText("L'IA a terminé : nouvelle version « Rendu pro (IA) » prête")
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir' }))
    expect(onOpen).toHaveBeenCalledWith('v2')
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
    await addAiNotice({ cvId: 'a', versionId: 'v3', label: 'Adapté (IA)', at: 'y' })
    fireEvent.click(await screen.findByRole('button', { name: 'Fermer' }))
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
    expect(await getAiNotices()).toEqual([])
  })

  it("demande perdue : message français et « Ouvrir le CV » ouvre le CV (pas une version)", async () => {
    const onOpen = vi.fn()
    render(<AiNotices onOpen={onOpen} />)
    await addAiNotice({ cvId: 'cv9', versionId: 'failed-j1', label: '', at: 'x', message: "Une demande IA n'a pas pu être traitée — refaites l'import" })
    await screen.findByText("Une demande IA n'a pas pu être traitée — refaites l'import")
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir le CV' }))
    expect(onOpen).toHaveBeenCalledWith('cv9')
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
  })
})
