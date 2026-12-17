// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyCV } from '../domain/cv'
import { db } from '../store/db'
import { getCV, saveCV } from '../store/cvs'
import { saveAccount } from '../account/subscription'
import { Editor, HIGHLIGHT_MS } from './Editor'
import * as pdf from '../export/exportPdf'
import * as cvs from '../store/cvs'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

beforeEach(async () => {
  await db.cvs.clear()
})

async function openEditor() {
  const cv = emptyCV('c1')
  await saveCV(cv)
  render(<Editor cvId={cv.id} />)
  await screen.findByLabelText('Prénom')
  return cv
}

const preview = () => document.querySelector('[data-testid="apercu"] .a4-page:not([data-measure] .a4-page)')

describe('Editor', () => {
  it("taper un nom met à jour l'aperçu", async () => {
    await openEditor()
    fireEvent.change(screen.getByLabelText('Prénom'), { target: { value: 'Awa' } })
    fireEvent.change(screen.getByLabelText('Nom'), { target: { value: 'Koné' } })
    await waitFor(() => expect(preview()?.textContent).toContain('Awa'))
    expect(preview()?.textContent?.toLowerCase()).toContain('koné')
  })

  it('Ctrl+Entrée dans Expérience ajoute une expérience vide avec le focus dedans', async () => {
    await openEditor()
    const add = screen.getByRole('button', { name: /ajouter une expérience/i })
    fireEvent.click(add)
    const first = await screen.findAllByLabelText('Poste')
    expect(first).toHaveLength(1)
    first[0].focus()
    fireEvent.keyDown(first[0], { key: 'Enter', ctrlKey: true })
    const roles = await screen.findAllByLabelText('Poste')
    expect(roles).toHaveLength(2)
    expect((roles[1] as HTMLInputElement).value).toBe('')
    await waitFor(() => expect(document.activeElement).toBe(roles[1]))
  })

  it('sauvegarde 500 ms après la dernière frappe', async () => {
    const cv = await openEditor()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    fireEvent.change(screen.getByLabelText('Prénom'), { target: { value: 'A' } })
    act(() => vi.advanceTimersByTime(300))
    fireEvent.change(screen.getByLabelText('Prénom'), { target: { value: 'Awa' } })
    act(() => vi.advanceTimersByTime(499))
    expect((await getCV(cv.id))?.identity.firstName).toBe('')
    act(() => vi.advanceTimersByTime(1))
    await vi.waitFor(async () => expect((await getCV(cv.id))?.identity.firstName).toBe('Awa'))
  })

  it('limite le profil à 600 caractères avec un compteur', async () => {
    await openEditor()
    const profil = screen.getByLabelText('Profil') as HTMLTextAreaElement
    expect(profil.maxLength).toBe(600)
    fireEvent.change(profil, { target: { value: 'x'.repeat(700) } })
    expect(profil.value).toHaveLength(600)
    expect(screen.getByText('600 / 600')).toBeTruthy()
  })

  it('Alt+3 va à la rubrique Formation ; Ctrl+P, Imprimer et Ctrl+S passent tous par exportPdf(cv)', async () => {
    const cv0 = await openEditor()
    const spy = vi.spyOn(pdf, 'exportPdf').mockImplementation(() => {})
    fireEvent.keyDown(window, { key: '3', code: 'Digit3', altKey: true })
    expect(document.activeElement?.closest('[data-section]')?.getAttribute('data-section')).toBe('formation')
    fireEvent.change(document.querySelector('textarea')!, { target: { value: 'Profil.' } }) // CV sans contenu : impression désactivée
    fireEvent.keyDown(window, { key: 'p', ctrlKey: true })
    expect(spy).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(window, { key: 's', ctrlKey: true })
    expect(spy).toHaveBeenCalledTimes(2)
    fireEvent.click(screen.getByRole('button', { name: 'Imprimer / PDF' }))
    expect(spy).toHaveBeenCalledTimes(3)
    expect(spy.mock.calls.every(([cv]) => cv.id === cv0.id)).toBe(true) // toujours le CV ouvert : nom de fichier CV_<Nom>_<Prénom>
  })

  it('montre le badge Compatible ATS et change de modèle', async () => {
    const cv = await openEditor()
    expect(screen.getAllByText('Compatible ATS').length).toBeGreaterThanOrEqual(3)
    fireEvent.click(screen.getByRole('radio', { name: /Technique/ }))
    await waitFor(async () => expect((await getCV(cv.id))?.templateId).toBe('technical'), { timeout: 2000 })
  })
  it("échec d'enregistrement : garde la saisie, affiche l'erreur, réessaie", async () => {
    const cv = await openEditor()
    const real = cvs.saveCV
    const spy = vi.spyOn(cvs, 'saveCV').mockRejectedValueOnce(new Error('quota'))
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    fireEvent.change(screen.getByLabelText('Prénom'), { target: { value: 'Awa' } })
    await act(async () => vi.advanceTimersByTime(500))
    await vi.waitFor(() => expect(screen.getByRole('status').textContent).toBe("Échec de l'enregistrement, nouvel essai…"))
    expect((await getCV(cv.id))?.identity.firstName).toBe('')
    spy.mockImplementation(real)
    await act(async () => vi.advanceTimersByTime(500))
    await vi.waitFor(async () => expect((await getCV(cv.id))?.identity.firstName).toBe('Awa'))
    await vi.waitFor(() => expect(screen.getByRole('status').textContent).toBe('Enregistré'))
  })

  it("quitter l'éditeur avant 500 ms enregistre quand même", async () => {
    const cv = await openEditor()
    fireEvent.change(screen.getByLabelText('Prénom'), { target: { value: 'Awa' } })
    cleanup()
    await waitFor(async () => expect((await getCV(cv.id))?.identity.firstName).toBe('Awa'))
  })

  it('pagehide / beforeunload : écrit tout de suite la saisie en attente, sans attendre 500 ms', async () => {
    const cv = await openEditor()
    fireEvent.change(screen.getByLabelText('Prénom'), { target: { value: 'Awa' } })
    window.dispatchEvent(new Event('pagehide'))
    await waitFor(async () => expect((await getCV(cv.id))?.identity.firstName).toBe('Awa'))
    fireEvent.change(screen.getByLabelText('Nom'), { target: { value: 'Koné' } })
    window.dispatchEvent(new Event('beforeunload'))
    await waitFor(async () => expect((await getCV(cv.id))?.identity.lastName).toBe('Koné'))
  })

  it("réduit l'aperçu A4 à la largeur du panneau, jamais au-delà de 100 %", async () => {
    let cb: ResizeObserverCallback = () => {}
    vi.stubGlobal('ResizeObserver', class { constructor(c: ResizeObserverCallback) { cb = c } observe() {} disconnect() {} })
    await openEditor()
    const pane = screen.getByTestId('apercu')
    act(() => cb([{ contentRect: { width: 600 } } as ResizeObserverEntry], {} as ResizeObserver))
    const s = Number(pane.style.getPropertyValue('--preview-scale'))
    expect(s).toBeCloseTo((600 - 48) / ((210 / 25.4) * 96), 3)
    act(() => cb([{ contentRect: { width: 2000 } } as ResizeObserverEntry], {} as ResizeObserver))
    expect(pane.style.getPropertyValue('--preview-scale')).toBe('1')
    vi.unstubAllGlobals()
  })
})

describe('Editor : entretien guidé', () => {
  it('le bouton « Entretien guidé » appelle onGuided', async () => {
    const cv = emptyCV('c1')
    await saveCV(cv)
    const onGuided = vi.fn()
    render(<Editor cvId={cv.id} onGuided={onGuided} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Entretien guidé' }))
    expect(onGuided).toHaveBeenCalled()
  })
})

describe('Editor — extraction IA terminée en arrière-plan', () => {
  it('les champs arrivent dans l’éditeur ouvert et une modification suivante les garde', async () => {
    const { runAi } = await import('../ai/client')
    const { flushQueue } = await import('../ai/queue')
    await db.aiJobs.clear()
    await saveAccount({ userId: 'u', email: 'a@b.c' })
    const cv = await openEditor()
    fireEvent.change(screen.getByLabelText('Nom'), { target: { value: 'Kouassi' } })
    const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    await runAi('parse_text', { text: 'Awa KOFFI, Abidjan' }, cv.id)
    onLine.mockReturnValue(true)
    const result = { identity: { firstName: 'Awa', lastName: 'KOFFI', city: 'Abidjan' } }
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ ok: true, result, used: 1, limit: 30, serverDate: '2026-12-16' }))))
    await act(() => flushQueue())
    expect((screen.getByLabelText('Prénom') as HTMLInputElement).value).toBe('Awa')
    expect((screen.getByLabelText('Nom') as HTMLInputElement).value).toBe('Kouassi')
    fireEvent.change(screen.getByLabelText('Prénom'), { target: { value: 'Awa Marie' } })
    await waitFor(async () => expect((await getCV(cv.id))!.identity).toMatchObject({ firstName: 'Awa Marie', lastName: 'Kouassi', city: 'Abidjan' }), { timeout: 2000 })
    vi.unstubAllGlobals()
  })
})

describe('Editor – import', () => {
  it('le bouton « Importer » appelle onImport', async () => {
    const cv = emptyCV('c1')
    await saveCV(cv)
    const onImport = vi.fn()
    render(<Editor cvId={cv.id} onImport={onImport} onGuided={() => {}} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Importer' }))
    expect(onImport).toHaveBeenCalledTimes(1)
  })

  it('surbrillance par chemin : le champ Missions s\'allume avec 2 puces, puis plus rien après 5 s', async () => {
    const cv = emptyCV('c1')
    await saveCV({
      ...cv,
      identity: { ...cv.identity, firstName: 'Awa', lastName: 'Koné' },
      experiences: [{ id: 'e1', role: 'Comptable', company: 'BLS', city: '', start: '2024', end: null, bullets: ['Factures', 'Caisse'] }],
    })
    // On capte le minuteur de 5 s pour le déclencher à la main (les autres restent réels).
    const fiveSeconds: Array<() => void> = []
    const real = globalThis.setTimeout
    vi.spyOn(globalThis, 'setTimeout').mockImplementation(((fn: () => void, ms?: number, ...rest: unknown[]) => {
      if (ms === HIGHLIGHT_MS) return fiveSeconds.push(fn) as unknown as ReturnType<typeof setTimeout>
      return real(fn, ms, ...rest)
    }) as typeof setTimeout)
    render(<Editor cvId={cv.id} highlight={['identity.lastName', 'experiences.e1.bullets']} />)
    const last = (await screen.findByLabelText('Nom')) as HTMLInputElement
    const missions = screen.getByLabelText('Missions (une par ligne)') as HTMLTextAreaElement
    expect(missions.value).toBe('Factures\nCaisse')
    await waitFor(() => expect(last.classList.contains('field-imported')).toBe(true))
    expect(missions.classList.contains('field-imported')).toBe(true)
    expect((screen.getByLabelText('Prénom') as HTMLInputElement).classList.contains('field-imported')).toBe(false)
    expect((screen.getByLabelText('Poste') as HTMLInputElement).classList.contains('field-imported')).toBe(false)
    expect(fiveSeconds).toHaveLength(1)
    act(() => fiveSeconds.forEach((f) => f()))
    expect(last.classList.contains('field-imported')).toBe(false)
    expect(missions.classList.contains('field-imported')).toBe(false)
  })
})

describe('Editor — versions et adaptation à une offre', () => {
  it('sélecteur de versions : libellés, version en cours, bascule vers l’original', async () => {
    const v1 = emptyCV('c1')
    await saveCV(v1)
    const v2 = await cvs.createVersion(v1, 'Adapté : Caissière')
    const onOpenCv = vi.fn()
    render(<Editor cvId={v2.id} onOpenCv={onOpenCv} />)
    const select = (await screen.findByLabelText('Version du CV')) as HTMLSelectElement
    expect(select.value).toBe(v2.id)
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual(['V1 · Version 1', 'V2 · Adapté : Caissière (en cours)'])
    fireEvent.change(select, { target: { value: v1.id } })
    expect(onOpenCv).toHaveBeenCalledWith(v1.id)
  })

  it('pas de sélecteur avec une seule version ; « Adapter à une offre » ouvre le panneau', async () => {
    const cv = emptyCV('c1')
    await saveCV(cv)
    render(<Editor cvId={cv.id} onOpenCv={vi.fn()} />)
    await screen.findByLabelText('Prénom')
    expect(screen.queryByLabelText('Version du CV')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Adapter à une offre' }))
    expect(await screen.findByLabelText("Texte de l'offre")).toBeTruthy()
  })
  it('site web, outils, qualités, format et taille du texte sont enregistrés', async () => {
    const cv = await openEditor()
    fireEvent.change(screen.getByLabelText('Site web / LinkedIn'), { target: { value: 'linkedin.com/in/awa' } })
    fireEvent.click(screen.getByRole('button', { name: /ajouter : outil/i }))
    fireEvent.change(await screen.findByLabelText('Outil'), { target: { value: 'Excel' } })
    fireEvent.click(screen.getByRole('button', { name: /ajouter : qualité/i }))
    fireEvent.change(await screen.findByLabelText('Qualité'), { target: { value: 'Sérieux' } })
    fireEvent.change(screen.getByLabelText('Format du papier'), { target: { value: 'A3' } })
    fireEvent.change(screen.getByLabelText('Taille du texte'), { target: { value: '1.1' } })
    expect(screen.getAllByText('Outils informatiques').length).toBeGreaterThan(0)
    await waitFor(async () => {
      const saved = (await getCV(cv.id))!
      expect(saved.identity.website).toBe('linkedin.com/in/awa')
      expect(saved.itTools).toEqual(['Excel'])
      expect(saved.softSkills).toEqual(['Sérieux'])
      expect(saved.paperSize).toBe('A3')
      expect(saved.fontScale).toBeCloseTo(1.1)
    })
    expect(document.querySelector('[data-testid="apercu"] .a4-page.paper-a3')).toBeTruthy()
  })

  describe('photo : recadrage', () => {
    const stubBrowser = () => {
      vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width: 800, height: 600, close: vi.fn() })))
      URL.createObjectURL = vi.fn(() => 'blob:x')
      URL.revokeObjectURL = vi.fn()
      const draw = vi.fn()
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect: vi.fn(), drawImage: draw } as unknown as CanvasRenderingContext2D)
      vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/jpeg;base64,AAAA')
      return draw
    }
    const choose = () => fireEvent.change(screen.getByLabelText('Choisir une photo'), { target: { files: [new File(['x'], 'moi.png', { type: 'image/png' })] } })

    it('choisir un fichier ouvre la fenêtre ; Valider stocke un JPEG carré ; Retirer', async () => {
      const draw = stubBrowser()
      const cv = await openEditor()
      choose()
      expect(await screen.findByRole('dialog', { name: 'Recadrer la photo' })).toBeTruthy()
      const valider = screen.getByRole('button', { name: 'Valider' })
      await waitFor(() => expect((valider as HTMLButtonElement).disabled).toBe(false))
      fireEvent.click(valider)
      await waitFor(async () => expect((await getCV(cv.id))?.identity.photo).toBe('data:image/jpeg;base64,AAAA'))
      expect(screen.queryByRole('dialog')).toBeNull()
      // zone source carrée de 600 px (petit côté de 800×600) vers un canvas 600×600
      expect(draw.mock.calls[0].slice(1)).toEqual([100, 0, 600, 600, 0, 0, 600, 600])
      fireEvent.click(await screen.findByRole('button', { name: 'Retirer' }))
      await waitFor(async () => expect((await getCV(cv.id))?.identity.photo).toBeNull())
      expect(screen.getByRole('button', { name: 'Ajouter une photo' })).toBeTruthy()
    })

    it('Annuler (ou Échap) laisse la photo inchangée', async () => {
      stubBrowser()
      const cv = await openEditor()
      choose()
      fireEvent.click(await screen.findByRole('button', { name: 'Annuler' }))
      expect(screen.queryByRole('dialog')).toBeNull()
      expect((await getCV(cv.id))?.identity.photo ?? null).toBeNull()
      choose()
      fireEvent.keyDown(await screen.findByRole('dialog'), { key: 'Escape' })
      expect(screen.queryByRole('dialog')).toBeNull()
      expect((await getCV(cv.id))?.identity.photo ?? null).toBeNull()
    })

    it('Recadrer rouvre la fenêtre sur une photo existante ; Entrée valide', async () => {
      stubBrowser()
      const cv = await openEditor()
      choose()
      fireEvent.click(await screen.findByRole('button', { name: 'Valider' }))
      fireEvent.click(await screen.findByRole('button', { name: 'Recadrer' }))
      const dialog = await screen.findByRole('dialog')
      fireEvent.keyDown(dialog, { key: '+' })
      expect(screen.getByText('1.1×')).toBeTruthy()
      await waitFor(() => expect((screen.getByRole('button', { name: 'Valider' }) as HTMLButtonElement).disabled).toBe(false))
      fireEvent.keyDown(dialog, { key: 'Enter' })
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
      await waitFor(async () => expect((await getCV(cv.id))?.identity.photo).toBe('data:image/jpeg;base64,AAAA'))
    })
  })
})
