import { useEffect, useRef, useState, type FormEvent } from 'react'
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

  if (missing) return <p className="p-8 text-slate-600">CV introuvable.</p>
  if (!cv) return <p className="p-8 text-slate-500">Chargement…</p>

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

  const btn = 'rounded-md px-4 py-2 text-sm font-medium'

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <form onSubmit={onSubmit} className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold text-slate-900">{q.ask}</h1>
        <input
          ref={inputRef}
          type="text"
          aria-label="Ta réponse"
          value={value}
          placeholder={q.placeholder}
          autoComplete="off"
          onChange={(e) => setValue(e.target.value)}
          className="mt-4 w-full rounded-md border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-200"
        />
        {hint && <p role="alert" className="mt-2 text-sm font-medium text-amber-700">{hint}</p>}
        {error && <p role="alert" className="mt-2 text-sm font-medium text-red-600">Échec de l'enregistrement, réessaie.</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {q.yesNo ? (
            <>
              <button type="button" onClick={() => void submit('Oui')} className={`${btn} bg-blue-700 text-white hover:bg-blue-800`}>
                Oui
              </button>
              <button type="button" onClick={() => void submit('Non')} className={`${btn} border border-slate-300 bg-white text-slate-800 hover:bg-slate-50`}>
                Non
              </button>
            </>
          ) : (
            <button type="submit" className={`${btn} bg-blue-700 text-white hover:bg-blue-800`}>
              {value.trim() ? 'Suivant (Entrée)' : 'Passer (Entrée)'}
            </button>
          )}
          <button
            type="button"
            disabled={!onRephrase}
            title={onRephrase ? undefined : (disabledReason ?? "Disponible avec l'IA (bientôt)")}
            onClick={() => void rephrase()}
            className={`${btn} ml-auto border border-slate-300 bg-white text-slate-800 enabled:hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400`}
          >
            Rendre pro
          </button>
        </div>
      </form>
    </div>
  )
}
