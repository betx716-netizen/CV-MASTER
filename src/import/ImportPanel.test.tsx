// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { Document, Packer, Paragraph } from 'docx'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyCV } from '../domain/cv'
import { db } from '../store/db'
import { getCV, saveCV } from '../store/cvs'
import { runAi, type AiOutcome } from '../ai/client'
import { ImportPanel, MSG_QUEUED, MSG_QUOTA } from './ImportPanel'
import { MSG_NO_WEBCAM } from './WebcamCapture'
import { MSG_NO_DICTATION } from './voice'

vi.mock('../ai/client', () => ({ runAi: vi.fn() }))
vi.mock('./image', () => ({ prepareImage: vi.fn(async () => ({ image: 'QUJD', mimeType: 'image/jpeg' })) }))

const ai = vi.mocked(runAi)
const reply = (o: AiOutcome) => ai.mockResolvedValue(o)

let cvId = ''
beforeEach(async () => {
  await db.cvs.clear()
  const cv = emptyCV('client-1')
  cvId = cv.id
  await saveCV(cv)
  ai.mockReset()
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const setup = () => {
  const onImported = vi.fn()
  render(<ImportPanel cvId={cvId} onImported={onImported} />)
  return { onImported }
}
const paste = (text: string) => fireEvent.change(screen.getByLabelText('Texte à analyser'), { target: { value: text } })
const analyse = () => fireEvent.click(screen.getByRole('button', { name: 'Analyser' }))

describe('ImportPanel – Coller', () => {
  it('un message WhatsApp avec emojis part à parse_text sous forme nettoyée', async () => {
    reply({ kind: 'queued' })
    setup()
    paste('Salut 👋 je suis Awa Koné 😊 comptable à Abidjan 🇨🇮')
    analyse()
    await waitFor(() => expect(ai).toHaveBeenCalledTimes(1))
    expect(ai).toHaveBeenCalledWith('parse_text', { text: 'Salut je suis Awa Koné comptable à Abidjan' }, cvId)
  })

  it('quota : bannière « IA épuisée… » et le texte reste dans l\'onglet', async () => {
    reply({ kind: 'quota' })
    const { onImported } = setup()
    paste('Awa Koné, comptable')
    analyse()
    expect((await screen.findByRole('alert')).textContent).toBe(MSG_QUOTA)
    expect(MSG_QUOTA).toBe("IA épuisée pour aujourd'hui, reprise demain")
    expect((screen.getByLabelText('Texte à analyser') as HTMLTextAreaElement).value).toBe('Awa Koné, comptable')
    expect(onImported).not.toHaveBeenCalled()
  })

  it('file d\'attente : message d\'attente de connexion, texte conservé', async () => {
    reply({ kind: 'queued' })
    setup()
    paste('Awa Koné')
    analyse()
    expect((await screen.findByRole('alert')).textContent).toBe(MSG_QUEUED)
    expect(MSG_QUEUED).toBe('En attente de connexion — le CV sera rempli automatiquement')
    expect((screen.getByLabelText('Texte à analyser') as HTMLTextAreaElement).value).toBe('Awa Koné')
  })

  it('échec : message de l\'issue affiché, texte conservé', async () => {
    reply({ kind: 'failed', message: "L'IA n'a pas compris, vérifiez le texte" })
    setup()
    paste('blabla')
    analyse()
    expect((await screen.findByRole('alert')).textContent).toBe("L'IA n'a pas compris, vérifiez le texte")
    expect((screen.getByLabelText('Texte à analyser') as HTMLTextAreaElement).value).toBe('blabla')
  })

  it('succès : fusion dans le CV sauvegardé et liste des valeurs ajoutées pour la surbrillance', async () => {
    const cv = (await getCV(cvId))!
    await saveCV({ ...cv, identity: { ...cv.identity, firstName: 'Awa' } })
    reply({ kind: 'done', result: { identity: { firstName: 'Fanta', lastName: 'Koné' }, skills: ['Excel'] } })
    const { onImported } = setup()
    paste('Awa Koné, Excel')
    analyse()
    await waitFor(() => expect(onImported).toHaveBeenCalled())
    const saved = await getCV(cvId)
    expect(saved?.identity.firstName).toBe('Awa') // saisie jamais écrasée
    expect(saved?.identity.lastName).toBe('Koné')
    expect(saved?.skills).toEqual(['Excel'])
    expect(onImported.mock.calls[0][0].sort()).toEqual(['identity.lastName', 'skills.0'])
  })

  it('texte vide : rien n\'est envoyé', async () => {
    setup()
    analyse()
    expect((await screen.findByRole('alert')).textContent).toMatch(/rien à analyser/)
    expect(ai).not.toHaveBeenCalled()
  })
})

describe('ImportPanel – Photo', () => {
  it('envoie la photo réduite à parse_image', async () => {
    reply({ kind: 'queued' })
    setup()
    fireEvent.click(screen.getByRole('tab', { name: 'Photo' }))
    const input = screen.getByLabelText('Photo du CV') as HTMLInputElement
    expect(input.accept).toBe('image/*')
    expect(input.hasAttribute('capture')).toBe(true)
    fireEvent.change(input, { target: { files: [new File(['x'], 'cv.jpg', { type: 'image/jpeg' })] } })
    await waitFor(() => expect(ai).toHaveBeenCalledWith('parse_image', { image: 'QUJD', mimeType: 'image/jpeg' }, cvId))
  })
})

describe('ImportPanel – Fichier', () => {
  it('un .docx est lu en local puis envoyé à parse_text', async () => {
    reply({ kind: 'quota' })
    setup()
    fireEvent.click(screen.getByRole('tab', { name: 'Fichier' }))
    const buf = await Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph('Licence en Commerce International')] }] }))
    fireEvent.change(screen.getByLabelText('Fichier Word ou PDF'), { target: { files: [new File([new Uint8Array(buf)], 'cv.docx')] } })
    await waitFor(() => expect(ai).toHaveBeenCalled())
    expect(ai.mock.calls[0][0]).toBe('parse_text')
    expect((ai.mock.calls[0][1] as { text: string }).text).toContain('Licence en Commerce International')
    expect((await screen.findByRole('alert')).textContent).toBe(MSG_QUOTA)
    expect((screen.getByLabelText('Texte du fichier') as HTMLTextAreaElement).value).toContain('Licence')
  })

  it('un fichier illisible affiche une erreur sans appeler l\'IA', async () => {
    setup()
    fireEvent.click(screen.getByRole('tab', { name: 'Fichier' }))
    fireEvent.change(screen.getByLabelText('Fichier Word ou PDF'), { target: { files: [new File(['x'], 'cv.txt')] } })
    expect((await screen.findByRole('alert')).textContent).toMatch(/Format non pris en charge/)
    expect(ai).not.toHaveBeenCalled()
  })
})

class FakeRecognition {
  lang = ''
  continuous = false
  interimResults = false
  onresult: (e: unknown) => void = () => {}
  onerror = null
  onend: () => void = () => {}
  start() {}
  stop() {
    this.onend()
  }
}

describe('ImportPanel – Dictée', () => {
  it('navigateur sans reconnaissance vocale : message, pas de plantage', () => {
    vi.stubGlobal('SpeechRecognition', undefined)
    vi.stubGlobal('webkitSpeechRecognition', undefined)
    setup()
    fireEvent.click(screen.getByRole('tab', { name: 'Dictée' }))
    expect(screen.getByText(MSG_NO_DICTATION)).toBeTruthy()
    expect(MSG_NO_DICTATION).toBe('Dictée non disponible sur ce navigateur')
  })

  it('la dictée fr-FR est transcrite puis envoyée à parse_text', async () => {
    reply({ kind: 'queued' })
    const made: FakeRecognition[] = []
    vi.stubGlobal('webkitSpeechRecognition', class extends FakeRecognition {
      constructor() {
        super()
        made.push(this)
      }
    })
    setup()
    fireEvent.click(screen.getByRole('tab', { name: 'Dictée' }))
    fireEvent.click(screen.getByRole('button', { name: 'Démarrer la dictée' }))
    const rec = made[0]
    expect(rec.lang).toBe('fr-FR')
    act(() => rec.onresult({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: 'Je suis Awa Koné' } }, { isFinal: false, 0: { transcript: 'comptable' } }] }))
    expect((screen.getByLabelText('Texte dicté') as HTMLTextAreaElement).value).toBe('Je suis Awa Koné comptable')
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter la dictée' }))
    analyse()
    await waitFor(() => expect(ai).toHaveBeenCalledWith('parse_text', { text: 'Je suis Awa Koné comptable' }, cvId))
  })

  it('relancer la dictée ajoute à la suite du texte existant (corrections manuelles conservées)', async () => {
    const made: FakeRecognition[] = []
    vi.stubGlobal('webkitSpeechRecognition', class extends FakeRecognition {
      constructor() {
        super()
        made.push(this)
      }
    })
    setup()
    fireEvent.click(screen.getByRole('tab', { name: 'Dictée' }))
    const box = screen.getByLabelText('Texte dicté') as HTMLTextAreaElement
    fireEvent.change(box, { target: { value: 'Awa Koné, comptable' } })
    fireEvent.click(screen.getByRole('button', { name: 'Démarrer la dictée' }))
    act(() => made[0].onresult({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: 'Licence en commerce' } }] }))
    expect(box.value).toBe('Awa Koné, comptable Licence en commerce')
    fireEvent.click(screen.getByRole('button', { name: 'Arrêter la dictée' }))
    fireEvent.change(box, { target: { value: box.value + ' (IUPA)' } })
    fireEvent.click(screen.getByRole('button', { name: 'Démarrer la dictée' }))
    act(() => made[1].onresult({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: 'Excel' } }] }))
    expect(box.value).toBe('Awa Koné, comptable Licence en commerce (IUPA) Excel')
  })
})

describe('ImportPanel – Webcam', () => {
  const track = { stop: vi.fn() }
  const stream = { getTracks: () => [track] } as unknown as MediaStream
  const mockCamera = (impl: () => Promise<MediaStream>) => {
    const getUserMedia = vi.fn(impl)
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true })
    return getUserMedia
  }
  beforeEach(() => {
    track.stop.mockClear()
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: vi.fn() } as unknown as CanvasRenderingContext2D)
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((cb) => cb(new Blob(['jpg'], { type: 'image/jpeg' })))
  })
  afterEach(() => {
    vi.restoreAllMocks()
    Reflect.deleteProperty(navigator, 'mediaDevices')
  })
  const openCamera = async () => {
    setup()
    fireEvent.click(screen.getByRole('tab', { name: 'Photo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Prendre une photo' }))
    return screen.findByLabelText('Aperçu de la webcam') as Promise<HTMLVideoElement>
  }

  it('Capturer : image envoyée à parse_image via prepareImage, caméra coupée', async () => {
    reply({ kind: 'queued' })
    mockCamera(async () => stream)
    const video = await openCamera()
    Object.defineProperty(video, 'videoWidth', { value: 640 })
    Object.defineProperty(video, 'videoHeight', { value: 480 })
    await waitFor(() => expect((screen.getByRole('button', { name: 'Capturer' }) as HTMLButtonElement).disabled).toBe(false))
    fireEvent.click(screen.getByRole('button', { name: 'Capturer' }))
    await waitFor(() => expect(ai).toHaveBeenCalledWith('parse_image', { image: 'QUJD', mimeType: 'image/jpeg' }, cvId))
    expect(track.stop).toHaveBeenCalled()
    expect(screen.queryByLabelText('Aperçu de la webcam')).toBeNull()
  })

  it('Annuler coupe la caméra', async () => {
    mockCamera(async () => stream)
    await openCamera()
    await waitFor(() => expect((screen.getByRole('button', { name: 'Capturer' }) as HTMLButtonElement).disabled).toBe(false))
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }))
    expect(track.stop).toHaveBeenCalled()
    expect(ai).not.toHaveBeenCalled()
  })

  it('quitter l\'écran coupe la caméra', async () => {
    mockCamera(async () => stream)
    await openCamera()
    await waitFor(() => expect((screen.getByRole('button', { name: 'Capturer' }) as HTMLButtonElement).disabled).toBe(false))
    cleanup()
    expect(track.stop).toHaveBeenCalled()
  })

  it('permission refusée : message en français et sélecteur de fichier conservé', async () => {
    mockCamera(async () => Promise.reject(new DOMException('denied', 'NotAllowedError')))
    setup()
    fireEvent.click(screen.getByRole('tab', { name: 'Photo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Prendre une photo' }))
    expect((await screen.findByRole('alert')).textContent).toBe(MSG_NO_WEBCAM)
    expect(MSG_NO_WEBCAM).toBe('Aucune webcam disponible — choisissez un fichier')
    expect(screen.getByLabelText('Photo du CV')).toBeTruthy()
  })

  it('pas de caméra du tout : même message', async () => {
    setup()
    fireEvent.click(screen.getByRole('tab', { name: 'Photo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Prendre une photo' }))
    expect((await screen.findByRole('alert')).textContent).toBe(MSG_NO_WEBCAM)
  })
})
