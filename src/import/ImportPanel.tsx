import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, Camera, ClipboardPaste, FileUp, Mic, Sparkles } from 'lucide-react'
import { DarkBackdrop, btnDark, btnGold, btnLight, inputLight, label } from '../ui/brand'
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

const btn = btnGold
const area = `${inputLight} h-64 resize-none p-4`
const TAB_ICONS = { coller: ClipboardPaste, photo: Camera, fichier: FileUp, dictee: Mic } as const
const fileInput = 'block w-full rounded-2xl border-2 border-dashed border-stone-200 bg-stone-50 p-6 text-sm text-stone-600 file:mr-4 file:rounded-xl file:border-0 file:bg-[#1B3A5C] file:px-4 file:py-2 file:text-xs file:font-black file:uppercase file:tracking-wider file:text-white hover:border-[#C9A84C]'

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
    <DarkBackdrop>
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col gap-5 px-6 py-6">
      <header className="flex items-center gap-4">
        {onBack && (
          <button type="button" onClick={onBack} className={btnDark}>
            <ArrowLeft size={16} aria-hidden="true" />Éditeur
          </button>
        )}
        <div>
          <p className={label}>Remplir le CV automatiquement</p>
          <h1 className="text-3xl font-black italic tracking-tighter text-white">Importer <span className="not-italic text-[#C9A84C]">IA</span></h1>
        </div>
      </header>

      <div className="flex flex-col gap-5 rounded-[2rem] bg-white p-6 shadow-[0_30px_80px_rgba(0,0,0,0.6)]">
      <div role="tablist" aria-label="Source de l'import" className="grid grid-cols-4 gap-1 rounded-2xl bg-stone-100 p-1">
        {TABS.map((t) => {
          const Icon = TAB_ICONS[t.id as keyof typeof TAB_ICONS]
          return (
          <button key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${tab === t.id ? 'bg-[#050505] text-white shadow-md' : 'text-stone-500 hover:text-stone-900'}`}>
            {Icon && <Icon size={16} aria-hidden="true" className={tab === t.id ? 'text-[#C9A84C]' : ''} />}
            {t.label}
          </button>
          )
        })}
      </div>

      {banner && (
        <p role="alert" className={`rounded-xl border px-4 py-3 text-sm font-medium ${banner.tone === 'error' ? 'border-red-200 bg-red-50 text-red-800' : 'border-[#C9A84C]/40 bg-[#C9A84C]/10 text-[#6b5420]'}`}>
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
            <label className="flex flex-col gap-2 text-[11px] font-black uppercase tracking-[0.2em] text-stone-600">
              Photo du CV
              <input type="file" accept="image/*" capture="environment" aria-label="Photo du CV" disabled={busy} className={fileInput}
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
              <button type="button" className={`${btnLight} self-start`} disabled={busy} onClick={() => { setBanner(null); setCamera(true) }}>
                <Camera size={16} aria-hidden="true" />Prendre une photo
              </button>
            )}
            {photo && !busy && banner?.tone === 'error' && <button type="button" className={btn} onClick={() => void sendPhoto(photo)}>Réessayer</button>}
            {busy && <p className="text-sm font-medium text-stone-600">Analyse en cours…</p>}
          </>
        )}
        {tab === 'fichier' && (
          <>
            <label className="flex flex-col gap-2 text-[11px] font-black uppercase tracking-[0.2em] text-stone-600">
              Fichier Word ou PDF
              <input type="file" accept=".docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                aria-label="Fichier Word ou PDF" disabled={busy} className={fileInput}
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
              <button type="button" className={`${btnLight} self-start`} onClick={toggleDictation} aria-pressed={listening}>
                {listening ? 'Arrêter la dictée' : 'Démarrer la dictée'}
              </button>
              <textarea aria-label="Texte dicté" className={area} value={spoken} readOnly={listening} onChange={(e) => setSpoken(e.target.value)}
                placeholder="Le texte dicté apparaît ici, vous pouvez le corriger" />
              <Action disabled={busy || listening} onClick={() => void sendText(spoken)} busy={busy} />
            </>
          ) : (
            <p className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-600">{MSG_NO_DICTATION}</p>
          ))}
      </div>
      </div>
      <p className="text-center text-xs text-stone-400">L'IA ne remplace jamais ce qui est déjà saisi : elle complète, et les champs ajoutés sont surlignés.</p>
    </div>
    </DarkBackdrop>
  )
}

function Action({ onClick, disabled, busy }: { onClick: () => void; disabled: boolean; busy: boolean }): ReactNode {
  return (
    <button type="button" className={`${btn} self-start`} onClick={onClick} disabled={disabled}>
      {!busy && <Sparkles size={16} aria-hidden="true" />}{busy ? 'Analyse en cours…' : 'Analyser'}
    </button>
  )
}
