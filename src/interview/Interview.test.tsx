// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyCV } from '../domain/cv'
import { getCV, saveCV } from '../store/cvs'
import { db } from '../store/db'
import { Interview } from './Interview'
import { questions } from './questions'

afterEach(cleanup)
beforeEach(async () => {
  await db.cvs.clear()
})

async function start(onDone = vi.fn(), onRephrase?: (text: string) => void) {
  const cv = emptyCV('c1')
  await saveCV(cv)
  render(<Interview cvId={cv.id} onDone={onDone} onRephrase={onRephrase} />)
  await screen.findByRole('textbox')
  return { cv, onDone }
}

/** Répond à la question affichée (Entrée = suivante). */
async function answer(ask: RegExp, value: string) {
  await screen.findByText(ask)
  fireEvent.change(screen.getByRole('textbox'), { target: { value } })
  fireEvent.submit(screen.getByRole('textbox').closest('form')!)
}

describe('Interview', () => {
  it('pose une question à la fois en français simple', async () => {
    await start()
    expect(screen.getByText(/votre prénom/i)).toBeTruthy()
    expect(screen.queryByText(/votre nom de famille/i)).toBeNull()
    expect(questions.every((q) => q.ask.length > 0 && q.id)).toBe(true)
  })

  it('« Non » à « déjà travaillé ? » saute les questions sur les expériences ; le CV contient diplôme et école', async () => {
    const { cv, onDone } = await start()
    await answer(/votre prénom/i, 'Awa')
    await answer(/nom de famille/i, 'Koné')
    await answer(/téléphone/i, '0102030405')
    await answer(/ville/i, 'Abidjan')
    await answer(/métier|poste/i, 'Secrétaire')
    await answer(/dernier diplôme/i, 'BTS Secrétariat')
    await answer(/quelle école/i, 'IUPA')
    await answer(/quelle année/i, '2024')
    await answer(/déjà travaillé/i, 'Non')
    // saute directement aux compétences
    await screen.findByText(/qu'est-ce que vous savez faire/i)
    expect(screen.queryByText(/quel était votre poste/i)).toBeNull()
    await answer(/qu'est-ce que vous savez faire/i, 'Word, Excel')
    await answer(/outils informatiques/i, 'Word, Excel')
    await answer(/vos qualités/i, 'Sérieux, ponctuel')
    await answer(/langues/i, 'Français, Anglais')
    await answer(/aimez faire|intérêt|loisir/i, 'Football; Musique')
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledTimes(1))
    const saved = (await getCV(cv.id))!
    expect(saved.identity).toMatchObject({ firstName: 'Awa', lastName: 'Koné', phone: '0102030405', city: 'Abidjan', title: 'Secrétaire' })
    expect(saved.education).toEqual([expect.objectContaining({ degree: 'BTS Secrétariat', school: 'IUPA', year: '2024' })])
    expect(saved.experiences).toEqual([])
    expect(saved.skills).toEqual(['Word', 'Excel'])
    expect(saved.itTools).toEqual(['Word', 'Excel'])
    expect(saved.softSkills).toEqual(['Sérieux', 'ponctuel'])
    expect(saved.languages.map((l) => l.name)).toEqual(['Français', 'Anglais'])
    expect(saved.interests).toEqual(['Football', 'Musique'])
  })

  it('boucle « Une autre expérience ? » : deux expériences enregistrées avec les réponses brutes', async () => {
    const { cv, onDone } = await start()
    for (const [re, v] of [[/votre prénom/i, 'Awa'], [/nom de famille/i, 'K'], [/téléphone/i, '01'], [/ville/i, 'Abj'], [/métier|poste visé|poste que/i, 'Vendeuse'],
      [/dernier diplôme/i, 'BAC'], [/quelle école/i, 'Lycée'], [/quelle année/i, '2020']] as const) await answer(re, v)
    await answer(/déjà travaillé/i, 'Oui')
    await answer(/quel était votre poste/i, 'Caissière')
    await answer(/où avez-vous travaillé|entreprise/i, 'Prosuma')
    await answer(/commencé en quelle année/i, '2021')
    await answer(/y êtes-vous toujours/i, '2023')
    await answer(/qu'est-ce que vous faisiez/i, "Encaisser; accueillir les clients")
    await answer(/autre expérience/i, 'Oui')
    await answer(/quel était votre poste/i, 'Vendeuse')
    await answer(/où avez-vous travaillé|entreprise/i, 'Marché')
    await answer(/commencé en quelle année/i, '2023')
    await answer(/y êtes-vous toujours/i, 'Oui, toujours')
    await answer(/qu'est-ce que vous faisiez/i, 'Vendre des habits')
    await answer(/autre expérience/i, 'Non')
    await answer(/qu'est-ce que vous savez faire/i, '')
    await answer(/outils informatiques/i, '')
    await answer(/vos qualités/i, '')
    await answer(/langues/i, '')
    await answer(/aimez faire|intérêt|loisir/i, '')
    await vi.waitFor(() => expect(onDone).toHaveBeenCalled())
    const saved = (await getCV(cv.id))!
    expect(saved.experiences).toHaveLength(2)
    expect(saved.experiences[0]).toMatchObject({ role: 'Caissière', company: 'Prosuma', start: '2021', end: '2023', bullets: ['Encaisser', 'accueillir les clients'] })
    expect(saved.experiences[1]).toMatchObject({ role: 'Vendeuse', company: 'Marché', start: '2023', end: null, bullets: ['Vendre des habits'] })
  })

  it('Entrée sur une réponse vide passe la question sans rien écrire', async () => {
    const { cv } = await start()
    await answer(/votre prénom/i, '')
    await screen.findByText(/nom de famille/i)
    expect((await getCV(cv.id))!.identity.firstName).toBe('')
  })

  it('« Rendre pro » est désactivé tant que l\'IA n\'est pas branchée, actif avec onRephrase', async () => {
    await start()
    const btn = screen.getByRole('button', { name: /rendre pro/i }) as HTMLButtonElement
    expect(btn.disabled).toBe(true)
    expect(btn.title).toBe('Disponible avec l\'IA (bientôt)')
    cleanup()
    const spy = vi.fn()
    await start(vi.fn(), spy)
    const on = screen.getByRole('button', { name: /rendre pro/i }) as HTMLButtonElement
    expect(on.disabled).toBe(false)
    fireEvent.click(on)
    expect(spy).toHaveBeenCalled()
  })

  it('« Rendre pro » remplace la réponse par le texte reformulé, ou affiche le message en gardant la saisie', async () => {
    const replies = [{ text: 'Gestion rigoureuse de la caisse' }, { message: "L'IA n'a pas compris, vérifiez le texte" }]
    const spy = vi.fn(async (_t: string) => replies.shift()!)
    await start(vi.fn(), spy)
    const box = screen.getByRole('textbox') as HTMLInputElement
    fireEvent.change(box, { target: { value: 'je tient la caisse' } })
    fireEvent.click(screen.getByRole('button', { name: /rendre pro/i }))
    await waitFor(() => expect(box.value).toBe('Gestion rigoureuse de la caisse'))
    expect(spy).toHaveBeenCalledWith('je tient la caisse')
    fireEvent.click(screen.getByRole('button', { name: /rendre pro/i }))
    await screen.findByText("L'IA n'a pas compris, vérifiez le texte")
    expect(box.value).toBe('Gestion rigoureuse de la caisse')
  })

  it('année invalide : « Non » est refusé avec une aide, « Non, en 2022 » donne 2022, « toujours » donne end = null', async () => {
    const { cv, onDone } = await start()
    for (const re of [/votre prénom/i, /nom de famille/i, /téléphone/i, /ville/i, /métier/i, /dernier diplôme/i, /quelle école/i, /quelle année/i]) await answer(re, '')
    await answer(/déjà travaillé/i, 'Oui')
    await answer(/quel était votre poste/i, 'Caissière')
    await answer(/où avez-vous travaillé/i, 'Prosuma')
    await answer(/commencé en quelle année/i, 'bientôt')
    expect((await screen.findByRole('alert')).textContent).toBe('Indiquez une année, ex. 2021')
    await answer(/commencé en quelle année/i, "en 2020")
    await answer(/y êtes-vous toujours/i, 'Non')
    expect((await screen.findByRole('alert')).textContent).toBe('Indiquez une année, ex. 2021')
    await answer(/y êtes-vous toujours/i, "Non, en 2022")
    await answer(/qu'est-ce que vous faisiez/i, '')
    await answer(/autre expérience/i, 'Oui')
    await answer(/quel était votre poste/i, 'Vendeuse')
    await answer(/où avez-vous travaillé/i, 'Marché')
    await answer(/commencé en quelle année/i, '2023')
    await answer(/y êtes-vous toujours/i, 'toujours')
    await answer(/qu'est-ce que vous faisiez/i, '')
    await answer(/autre expérience/i, 'Non')
    for (const re of [/savez faire/i, /outils informatiques/i, /vos qualités/i, /langues/i, /aimez faire/i]) await answer(re, '')
    await vi.waitFor(() => expect(onDone).toHaveBeenCalled())
    const saved = (await getCV(cv.id))!
    expect(saved.experiences.map((e) => [e.start, e.end])).toEqual([['2020', '2022'], ['2023', null]])
  })

  it('relancé sur un CV déjà rempli : ajoute sans écraser ni doubler les listes', async () => {
    const cv = emptyCV('c1')
    cv.skills = ['Word']
    cv.itTools = ['Excel']
    cv.softSkills = ['Sérieux']
    cv.languages = [{ name: 'Français', level: 'langue maternelle' }]
    cv.interests = ['Football']
    cv.education = [{ id: 'e0', degree: 'BAC', school: 'Lycée', year: '2020' }]
    await saveCV(cv)
    const onDone = vi.fn()
    render(<Interview cvId={cv.id} onDone={onDone} />)
    await screen.findByRole('textbox')
    for (const re of [/votre prénom/i, /nom de famille/i, /téléphone/i, /ville/i, /métier/i, /dernier diplôme/i, /quelle école/i, /quelle année/i]) await answer(re, '')
    await answer(/déjà travaillé/i, 'Non')
    await answer(/savez faire/i, 'word, Excel')
    await answer(/outils informatiques/i, 'excel, Word')
    await answer(/vos qualités/i, 'sérieux; Ponctuel')
    await answer(/langues/i, 'français; Anglais (courant, B2)')
    await answer(/aimez faire/i, 'football, Musique')
    await vi.waitFor(() => expect(onDone).toHaveBeenCalled())
    const saved = (await getCV(cv.id))!
    expect(saved.education).toHaveLength(1)
    expect(saved.skills).toEqual(['Word', 'Excel'])
    expect(saved.itTools).toEqual(['Excel', 'Word'])
    expect(saved.softSkills).toEqual(['Sérieux', 'Ponctuel'])
    expect(saved.languages).toEqual([{ name: 'Français', level: 'langue maternelle' }, { name: 'Anglais', level: 'courant, B2' }])
    expect(saved.interests).toEqual(['Football', 'Musique'])
  })
})
