import { useEffect, useRef, useState, type ReactNode } from 'react'
import { runAi, type AiOutcome } from '../ai/client'
import { mergeParsed } from '../ai/merge'
import type { AiAction } from '../domain/ai'
import type { CV } from '../domain/cv'
import { cleanText } from '../domain/sanitize'
import { getCV, saveCV } from '../store/cvs'
import { changedPaths } from './changed'
import { ExtractError, extractText } from './extract'
import { prepareImage } from './image'
import { MSG_NO_WEBCAM, WebcamCapture } from './WebcamCapture'
import { isDictationSupported, MSG_NO_DICTATION, startDictation, type Dictation } from './voice'

export const MSG_QUEUED = 'En attente de connexion — le CV sera rempli automatiquement'
export const MSG_QUOTA = "IA épuisée pour aujourd'hui, reprise demain"
const MSG_EMPTY = "Il n'y a rien à analyser : ajoutez du texte d'abord"

const TABS = [
  { id: 'coller', label: 'Coller' },
  { id: 'photo', label: 'Photo' },
  { id: 'fichier', label: 'Fichier' },
  { id: 'dictee', label: 'Dictée' },
] as const
type TabId = (typeof TABS)[number]['id']

type Banner = { tone: 'info' | 'error'; text: string }

type Props = {
  cvId: string
  /** Import réussi : valeurs ajoutées au CV, à surligner dans l'éditeur. */
  onImported: (changed: string[]) => void
  onBack?: () => void
}

const btn = 'rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50'
const area = 'h-64 w-full rounded-md border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-200'

/** Écran « Importer » : coller un message, photographier, charger un fichier ou dicter. */
export function ImportPanel({ cvId, onImported, onBack }: Props) {
  const [tab, setTab] = useState<TabId>('coller')
  const [pasted, setPasted] = useState('')
  const [spoken, setSpoken] = useState('')
  const [fileText, setFileText] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [banner, setBanner] = useState<Banner | null>(null)
  const [busy, setBusy] = useState(false)
  const [listening, setListening] = useState(false)
  const [camera, setCamera] = useState(false)
  const dictation = useRef<Dictation | null>(null)
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      dictation.current?.stop()
    }
  }, [])

  const fail = (text: string) => setBanner({ tone: 'error', text })

  /** Envoie à l'IA puis fusionne dans le CV. Le texte de l'opérateur n'est jamais effacé hors succès. */
  async function submit(action: AiAction, input: unknown) {
    setBusy(true)
    setBanner(null)
    let out: AiOutcome
    try {
      out = await runAi(action, input, cvId)
    } catch {
      out = { kind: 'failed', message: "L'IA n'a pas compris, vérifiez le texte" }
    }
    try {
      if (out.kind === 'done') {
        const before = await getCV(cvId)
        if (!before) return fail('CV introuvable')
        const after: CV = { ...mergeParsed(before, out.result as Partial<CV>), updatedAt: new Date().toISOString() }
        await saveCV(after)
        if (alive.current) onImported(changedPaths(before, after))
      } else if (alive.current) {
        if (out.kind === 'queued') setBanner({ tone: 'info', text: MSG_QUEUED })
        else if (out.kind === 'quota') fail(MSG_QUOTA)
        else fail(out.message)
      }
    } finally {
      if (alive.current) setBusy(false)
    }
  }

  const sendText = (raw: string) => {
    const text = cleanText(raw)
    if (!text) return fail(MSG_EMPTY)
    return submit('parse_text', { text })
  }

  const sendPhoto = async (file: File) => {
    setBusy(true)
    setBanner(null)
    try {
      const img = await prepareImage(file)
      await submit('parse_image', img)
    } catch {
      fail('Impossible de lire cette photo, reprenez-la')
    } finally {
      if (alive.current) setBusy(false)
    }
  }

  const sendFile = async (file: File) => {
    setBanner(null)
    setBusy(true)
    try {
      const text = await extractText(file)
      setFileText(text)
      await sendText(text)
    } catch (e) {
      fail(e instanceof ExtractError ? e.message : 'Impossible de lire ce fichier')
    } finally {
      if (alive.current) setBusy(false)
    }
  }

  const toggleDictation = () => {
    if (listening) return dictation.current?.stop()
    setBanner(null)
    // Le texte déjà présent (dicté avant ou corrigé à la main) est conservé : on ajoute à la suite.
    const base = spoken.replace(/\s+$/, '')
    const d = startDictation({
      onText: (t) => setSpoken(t ? (base ? `${base} ${t}` : t) : spoken),
      onEnd: () => alive.current && setListening(false),
      onError: (m) => alive.current && fail(m),
    })
    if (!d) return fail(MSG_NO_DICTATION)
    dictation.current = d
    setListening(true)
  }

  return (
    <div className="mx-auto flex h-screen max-w-3xl flex-col gap-4 p-4">
      <header className="flex items-center gap-3">
        {onBack && (
          <button type="button" onClick={onBack} className="rounded-md px-2 py-1 text-sm text-slate-700 hover:bg-slate-100">
            ← Éditeur
          </button>
        )}
        <h1 className="text-lg font-semibold text-slate-900">Importer</h1>
      </header>

      <div role="tablist" aria-label="Source de l'import" className="flex gap-1 border-b border-slate-200">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === t.id ? 'border-blue-700 font-semibold text-blue-800' : 'border-transparent text-slate-600 hover:text-slate-900'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {banner && (
        <p role="alert" className={`rounded-md border px-3 py-2 text-sm ${banner.tone === 'error' ? 'border-red-300 bg-red-50 text-red-800' : 'border-blue-200 bg-blue-50 text-blue-900'}`}>
          {banner.text}
        </p>
      )}

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="flex flex-col gap-3">
        {tab === 'coller' && (
          <>
            <textarea aria-label="Texte à analyser" className={area} value={pasted} onChange={(e) => setPasted(e.target.value)}
              placeholder="Collez ici le message WhatsApp ou le CV du client" />
            <Action disabled={busy} onClick={() => void sendText(pasted)} busy={busy} />
          </>
        )}
        {tab === 'photo' && (
          <>
            <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
              Photo du CV
              <input type="file" accept="image/*" capture="environment" aria-label="Photo du CV" disabled={busy}
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) {
                    setPhoto(f)
                    void sendPhoto(f)
                  }
                }} />
            </label>
            {camera ? (
              <WebcamCapture
                onCancel={() => setCamera(false)}
                onUnavailable={() => {
                  setCamera(false)
                  fail(MSG_NO_WEBCAM)
                }}
                onCapture={(f) => {
                  setCamera(false)
                  setPhoto(f)
                  void sendPhoto(f)
                }}
              />
            ) : (
              <button type="button" className={`${btn} self-start`} disabled={busy} onClick={() => { setBanner(null); setCamera(true) }}>
                Prendre une photo
              </button>
            )}
            {photo && !busy && banner?.tone === 'error' && <button type="button" className={btn} onClick={() => void sendPhoto(photo)}>Réessayer</button>}
            {busy && <p className="text-sm text-slate-600">Analyse en cours…</p>}
          </>
        )}
        {tab === 'fichier' && (
          <>
            <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
              Fichier Word ou PDF
              <input type="file" accept=".docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                aria-label="Fichier Word ou PDF" disabled={busy}
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) void sendFile(f)
                }} />
            </label>
            {fileText && (
              <>
                <textarea aria-label="Texte du fichier" className={area} value={fileText} onChange={(e) => setFileText(e.target.value)} />
                <Action disabled={busy} onClick={() => void sendText(fileText)} busy={busy} />
              </>
            )}
          </>
        )}
        {tab === 'dictee' &&
          (isDictationSupported() ? (
            <>
              <button type="button" className={btn} onClick={toggleDictation} aria-pressed={listening}>
                {listening ? 'Arrêter la dictée' : 'Démarrer la dictée'}
              </button>
              <textarea aria-label="Texte dicté" className={area} value={spoken} readOnly={listening} onChange={(e) => setSpoken(e.target.value)}
                placeholder="Le texte dicté apparaît ici, vous pouvez le corriger" />
              <Action disabled={busy || listening} onClick={() => void sendText(spoken)} busy={busy} />
            </>
          ) : (
            <p className="rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-700">{MSG_NO_DICTATION}</p>
          ))}
      </div>
    </div>
  )
}

function Action({ onClick, disabled, busy }: { onClick: () => void; disabled: boolean; busy: boolean }): ReactNode {
  return (
    <button type="button" className={`${btn} self-start`} onClick={onClick} disabled={disabled}>
      {busy ? 'Analyse en cours…' : 'Analyser'}
    </button>
  )
}
