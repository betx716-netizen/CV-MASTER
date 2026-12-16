// Dictée vocale (Web Speech API, français). Non disponible sur tous les navigateurs.
export const MSG_NO_DICTATION = 'Dictée non disponible sur ce navigateur'

type SpeechResultLike = { isFinal: boolean; 0: { transcript: string } }
type SpeechEventLike = { resultIndex: number; results: ArrayLike<SpeechResultLike> }
type RecognitionLike = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: SpeechEventLike) => void) | null
  onerror: ((e: { error?: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
}
type RecognitionCtor = new () => RecognitionLike

const ctor = (): RecognitionCtor | null => {
  const w = globalThis as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export const isDictationSupported = (): boolean => ctor() !== null

export type Dictation = { stop: () => void }

/** Démarre la dictée. `onText` reçoit le texte complet dicté depuis le départ (fin + provisoire). */
export function startDictation(handlers: { onText: (full: string) => void; onEnd: () => void; onError: (message: string) => void }): Dictation | null {
  const Ctor = ctor()
  if (!Ctor) return null
  const rec = new Ctor()
  rec.lang = 'fr-FR'
  rec.continuous = true
  rec.interimResults = true
  let finals = ''
  rec.onresult = (e) => {
    let interim = ''
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i]
      if (r.isFinal) finals += r[0].transcript + ' '
      else interim += r[0].transcript
    }
    handlers.onText((finals + interim).trim())
  }
  rec.onerror = (e) =>
    handlers.onError(e.error === 'not-allowed' ? 'Micro refusé : autorisez-le dans le navigateur' : e.error === 'no-speech' ? "Rien entendu, réessayez" : 'Dictée interrompue')
  rec.onend = () => handlers.onEnd()
  try {
    rec.start()
  } catch {
    return null
  }
  return { stop: () => rec.stop() }
}
