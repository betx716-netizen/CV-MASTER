import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, Info, MessageSquareText, Wand2 } from 'lucide-react'
import { DarkBackdrop, btnGold, btnLight, label } from '../ui/brand'
import type { CV } from '../domain/cv'
import { getCV, saveCV } from '../store/cvs'
import { onAiResult } from '../ai/events'
import { mergeParsed } from '../ai/merge'
import { applyAnswer, checkAnswer, isNo, questions, type Cursor, type Gates } from './questions'

type Props = {
  cvId: string
  onDone: () => void
  /** Reformule la réponse en cours. Sans lui, le bouton « Rendre pro » reste désactivé. */
  onRephrase?: (text: string) => Promise<RephraseReply> | void
  /** Pourquoi « Rendre pro » est coupé (ex. abonnement expiré), affiché en info-bulle. */
  disabledReason?: string | null
}

/** Texte reformulé à mettre dans le champ, ou message à afficher (la saisie est gardée). */
export type RephraseReply = { text: string } | { message: string }


const newCursor = (): Cursor => ({ experienceId: crypto.randomUUID(), educationId: crypto.randomUUID() })

/** Une question à la fois ; chaque réponse est écrite dans le CV tout de suite. Entrée = suivante. */
export function Interview({ cvId, onDone, onRephrase, disabledReason }: Props) {
  const [cv, setCv] = useState<CV | null>(null)
  const [missing, setMissing] = useState(false)
  const [index, setIndex] = useState(0)
  const [value, setValue] = useState('')
  const [error, setError] = useState(false)
  const [hint, setHint] = useState<string | null>(null)
  const gates = useRef<Gates>({})
  const cursor = useRef<Cursor>(newCursor())
  const latest = useRef<CV | null>(null)
  const busy = useRef(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let alive = true
    getCV(cvId).then((found) => {
      if (!alive) return
      if (found) {
        latest.current = found
        setCv(found)
      } else setMissing(true)
    })
    return () => {
      alive = false
    }
  }, [cvId])

  // Extraction IA terminée pendant l'entretien : fusion dans l'état courant, puis enregistrement.
  useEffect(
    () =>
      onAiResult(cvId, (parsed) => {
        if (!latest.current) return false
        const merged = { ...mergeParsed(latest.current, parsed), updatedAt: new Date().toISOString() }
        latest.current = merged
        setCv(merged)
        saveCV(merged).catch(() => setError(true))
        return true
      }),
    [cvId],
  )

  useEffect(() => {
    inputRef.current?.focus()
  }, [index, cv])

  if (missing) return <p className="min-h-screen bg-[#050505] p-8 text-stone-400">CV introuvable.</p>
  if (!cv) return <p className="min-h-screen bg-[#050505] p-8 text-xs font-black uppercase tracking-[0.3em] text-stone-500">Chargement…</p>

  const q = questions[index]

  /** Prochaine question à poser après `from`, en sautant celles dont skipIf est vrai. -1 = fini. */
  const nextAfter = (from: number): number => {
    for (let i = from + 1; i < questions.length; i++) {
      if (!questions[i].skipIf?.(latest.current!, gates.current)) return i
    }
    return -1
  }

  const rephrase = async () => {
    if (!onRephrase || busy.current) return
    busy.current = true
    try {
      const reply = await onRephrase(value)
      if (!reply) return
      if ('text' in reply) setValue(reply.text)
      else setHint(reply.message)
    } finally {
      busy.current = false
    }
  }

  const submit = async (raw: string) => {
    if (busy.current) return
    const problem = checkAnswer(q, raw)
    if (problem) return setHint(problem)
    setHint(null)
    busy.current = true
    try {
      const updated = applyAnswer(latest.current!, q, raw, cursor.current)
      if (updated !== latest.current) {
        const saved = { ...updated, updatedAt: new Date().toISOString() }
        await saveCV(saved)
        latest.current = saved
      }
      let next: number
      if (q.field === 'gate.worked') {
        gates.current = { ...gates.current, worked: !isNo(raw) }
        next = nextAfter(index)
      } else if (q.field === 'gate.anotherExperience' && !isNo(raw)) {
        // « Une autre expérience ? » oui : on repart sur une nouvelle expérience.
        cursor.current = { ...cursor.current, experienceId: crypto.randomUUID() }
        next = questions.findIndex((x) => x.field === 'experience.role')
      } else {
        next = nextAfter(index)
      }
      setError(false)
      setValue('')
      if (next === -1) onDone()
      else setIndex(next)
    } catch {
      setError(true)
    } finally {
      busy.current = false
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (q.yesNo && !value.trim()) return // oui/non : il faut répondre
    void submit(value)
  }

  return (
    <DarkBackdrop>
    <div className="flex min-h-screen flex-col items-center justify-center p-6">
      <p className={`${label} mb-4 flex items-center gap-2`}><MessageSquareText size={14} className="text-[#C9A84C]" aria-hidden="true" />Entretien guidé</p>
      <form onSubmit={onSubmit} className="w-full max-w-2xl rounded-[2rem] bg-white p-8 shadow-[0_30px_80px_rgba(0,0,0,0.6)]">
        <h1 className="text-2xl font-black italic leading-tight tracking-tight text-[#1B3A5C]">{q.ask}</h1>
        <input
          ref={inputRef}
          type="text"
          aria-label="Ta réponse"
          value={value}
          placeholder={q.placeholder}
          autoComplete="off"
          onChange={(e) => setValue(e.target.value)}
          className="mt-6 w-full rounded-2xl border border-stone-200 bg-stone-50 px-5 py-4 text-lg text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-[#C9A84C] focus:bg-white focus:ring-4 focus:ring-[#C9A84C]/15 font-medium normal-case tracking-normal"
        />
        {hint && <p role="alert" className="mt-3 rounded-xl bg-amber-50 px-4 py-2 text-sm font-medium text-amber-800">{hint}</p>}
        {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-2 text-sm font-medium text-red-700">Échec de l'enregistrement, réessaie.</p>}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {q.yesNo ? (
            <>
              <button type="button" onClick={() => void submit('Oui')} className={`${btnGold} px-8`}>
                Oui
              </button>
              <button type="button" onClick={() => void submit('Non')} className={`${btnLight} px-8 py-2.5`}>
                Non
              </button>
            </>
          ) : (
            <button type="submit" className={btnGold}>
              {value.trim() ? 'Suivant (Entrée)' : 'Passer (Entrée)'}<ArrowRight size={16} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            disabled={!onRephrase}
            title={onRephrase ? undefined : (disabledReason ?? "Disponible avec l'IA (bientôt)")}
            onClick={() => void rephrase()}
            className={`${btnLight} ml-auto py-2.5`}
          >
            <Wand2 size={16} className="text-[#C9A84C]" aria-hidden="true" />Rendre pro
          </button>
        </div>
        {!onRephrase && disabledReason && (
          <p className="mt-3 flex items-center justify-end gap-1.5 text-xs text-stone-500">
            <Info size={13} aria-hidden="true" />« Rendre pro » indisponible : {disabledReason}
          </p>
        )}
      </form>
      <p className="mt-4 text-xs text-stone-500">Entrée pour valider · laissez vide pour passer la question</p>
    </div>
    </DarkBackdrop>
  )
}
