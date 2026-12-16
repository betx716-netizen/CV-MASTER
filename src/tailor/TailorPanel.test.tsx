// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyCV } from '../domain/cv'
import { db } from '../store/db'
import { getCV, listVersions, saveCV } from '../store/cvs'
import * as cvs from '../store/cvs'
import { runAi, type AiOutcome } from '../ai/client'
import { MSG_QUEUED, MSG_QUOTA, MSG_SAVE_FAILED, TailorPanel } from './TailorPanel'

vi.mock('../ai/client', async (orig) => ({ ...(await orig<typeof import('../ai/client')>()), runAi: vi.fn() }))
const ai = vi.mocked(runAi)
const reply = (o: AiOutcome) => ai.mockResolvedValue(o)

let cvId = ''
let original = emptyCV('client-1')
beforeEach(async () => {
  await db.cvs.clear()
  original = emptyCV('client-1')
  original.profile = 'Caissière'
  original.skills = ['Excel', 'Accueil client', 'Anglais']
  cvId = original.id
  await saveCV(original)
  ai.mockReset()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const offer = (text = 'Caissière polyvalente\nExcel, accueil client, gestion de caisse') =>
  fireEvent.change(screen.getByLabelText("Texte de l'offre"), { target: { value: text } })
const go = () => fireEvent.click(screen.getByRole('button', { name: 'Adapter le CV' }))

describe('TailorPanel', () => {
  it('crée la version « Adapté : <titre> », garde l’original, affiche avant/après et manquants', async () => {
    reply({ kind: 'done', result: { keywords: ['Excel', 'accueil client', 'gestion de caisse', 'Python'], cv: { profile: 'Caissière avec gestion de caisse', skills: ['Excel', 'Accueil client'] } } })
    const onOpen = vi.fn()
    render(<TailorPanel cvId={cvId} onOpen={onOpen} />)
    offer()
    fireEvent.change(screen.getByLabelText("Titre de l'offre"), { target: { value: 'Caissière Prosuma' } })
    go()
    await screen.findByText(/Avant : 50 % → Après : 75 %/)
    expect(screen.getByText('Python')).toBeTruthy()
    expect(await getCV(cvId)).toEqual(original)
    const [v1, v2] = await listVersions('client-1')
    expect(v1.id).toBe(cvId)
    expect(v2).toMatchObject({ version: 2, label: 'Adapté : Caissière Prosuma', parentId: cvId, skills: ['Excel', 'Accueil client', 'Anglais'] })
    expect(ai).toHaveBeenCalledWith('tailor_to_offer', expect.objectContaining({ offer: expect.stringContaining('Excel'), title: 'Caissière Prosuma' }), cvId)
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir la version adaptée' }))
    expect(onOpen).toHaveBeenCalledWith(v2.id)
  })

  it('sans titre : première ligne de l’offre, 40 caractères max', async () => {
    reply({ kind: 'done', result: { keywords: ['Excel'], cv: { profile: 'p', skills: ['Excel'] } } })
    render(<TailorPanel cvId={cvId} onOpen={vi.fn()} />)
    offer('Responsable de la comptabilité générale et analytique du groupe\nExcel')
    go()
    await screen.findByText(/Avant/)
    expect((await listVersions('client-1'))[1].label).toBe('Adapté : Responsable de la comptabilité générale')
  })

  it('hors ligne : message d’attente, aucune version créée ici', async () => {
    reply({ kind: 'queued' })
    render(<TailorPanel cvId={cvId} onOpen={vi.fn()} />)
    offer()
    go()
    await screen.findByText(MSG_QUEUED)
    expect(await listVersions('client-1')).toHaveLength(1)
  })

  it('quota, échec et réponse mal formée : message clair, rien de créé', async () => {
    render(<TailorPanel cvId={cvId} onOpen={vi.fn()} />)
    offer()
    reply({ kind: 'quota' })
    go()
    await screen.findByText(MSG_QUOTA)
    reply({ kind: 'failed', message: "L'IA n'a pas compris, vérifiez le texte" })
    go()
    await screen.findByText("L'IA n'a pas compris, vérifiez le texte")
    reply({ kind: 'done', result: { profile: 'x' } })
    go()
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain("n'a pas compris"))
    expect(await listVersions('client-1')).toHaveLength(1)
  })

  it('échec de création de la version : message d’enregistrement, pas « l’IA n’a pas compris »', async () => {
    reply({ kind: 'done', result: { keywords: ['Excel'], cv: { profile: 'p', skills: ['Excel'] } } })
    vi.spyOn(cvs, 'createVersion').mockRejectedValue(new Error('disk'))
    render(<TailorPanel cvId={cvId} onOpen={vi.fn()} />)
    offer()
    go()
    await screen.findByText(MSG_SAVE_FAILED)
  })

  it('puces réécrites dans la nouvelle version, indice sur les manquants', async () => {
    const cv = (await getCV(cvId))!
    cv.experiences = [{ id: 'e1', role: 'Caissière', company: 'Prosuma', city: '', start: '2019', end: null, bullets: ['Tenue de la caisse', 'Accueil'] }]
    await saveCV(cv)
    reply({ kind: 'done', result: { keywords: ['gestion de caisse', 'Python'], cv: { profile: 'Caissière', skills: ['Excel'], experiences: [{ id: 'e1', bullets: ['Gestion de caisse rigoureuse'] }] } } })
    render(<TailorPanel cvId={cvId} onOpen={vi.fn()} />)
    offer()
    go()
    await screen.findByText(/Après : 50 %/)
    expect(screen.getByText(/seulement si le client a vraiment cette compétence/)).toBeTruthy()
    const v2 = (await listVersions('client-1'))[1]
    expect(v2.experiences[0].bullets).toEqual(['Gestion de caisse rigoureuse'])
    expect(v2.skills).toEqual(['Excel', 'Accueil client', 'Anglais']) // compétences omises conservées
    expect((await getCV(cvId))!.experiences[0].bullets).toEqual(['Tenue de la caisse', 'Accueil'])
  })

  it('offre vide : pas d’appel IA', async () => {
    render(<TailorPanel cvId={cvId} onOpen={vi.fn()} />)
    go()
    await screen.findByText(/Collez d'abord/)
    expect(ai).not.toHaveBeenCalled()
  })
})
