import { useState } from 'react'
import { Target, X } from 'lucide-react'
import { btnGold, inputLight } from '../ui/brand'
import { runAi } from '../ai/client'
import { createVersion, getCV } from '../store/cvs'
import { applyTailor, parseTailorResult, tailorLabel, tailorTitle } from './apply'
import { matchScore } from './score'

export const MSG_QUEUED = 'En attente de connexion — la version adaptée sera créée automatiquement'
export const MSG_QUOTA = "IA épuisée pour aujourd'hui, reprise demain"
const MSG_NOT_UNDERSTOOD = "L'IA n'a pas compris, vérifiez le texte"
export const MSG_SAVE_FAILED = "Erreur d'enregistrement de la version"
const MSG_EMPTY = "Collez d'abord le texte de l'offre d'emploi"

type Outcome =
  | { kind: 'done'; versionId: string; before: number; after: number; missing: string[] }
  | { kind: 'info'; text: string }
  | { kind: 'error'; text: string }

type Props = {
  cvId: string
  /** Ouvre la version adaptée dans l'éditeur. */
  onOpen: (versionId: string) => void
  onClose?: () => void
}

const field = inputLight

/** « Adapter à une offre » : l'IA ajuste profil et compétences, le score se calcule ici, le résultat devient une nouvelle version. */
export function TailorPanel({ cvId, onOpen, onClose }: Props) {
  const [offer, setOffer] = useState('')
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const [outcome, setOutcome] = useState<Outcome | null>(null)

  const run = async () => {
    if (busy) return
    if (!offer.trim()) return setOutcome({ kind: 'error', text: MSG_EMPTY })
    setBusy(true)
    setOutcome(null)
    try {
      const cv = await getCV(cvId)
      if (!cv) return setOutcome({ kind: 'error', text: 'CV introuvable.' })
      const label = tailorTitle(title, offer)
      const out = await runAi('tailor_to_offer', { cv, offer, title: label }, cvId)
      if (out.kind === 'queued') return setOutcome({ kind: 'info', text: MSG_QUEUED })
      if (out.kind === 'quota') return setOutcome({ kind: 'error', text: MSG_QUOTA })
      if (out.kind === 'failed') return setOutcome({ kind: 'error', text: out.message })
      const tailored = parseTailorResult(out.result)
      if (!tailored) return setOutcome({ kind: 'error', text: MSG_NOT_UNDERSTOOD })
      const adapted = applyTailor(cv, tailored)
      let version
      try {
        version = await createVersion(adapted, tailorLabel(label))
      } catch {
        return setOutcome({ kind: 'error', text: MSG_SAVE_FAILED })
      }
      setOutcome({
        kind: 'done',
        versionId: version.id,
        before: matchScore(cv, tailored.keywords).percent,
        after: matchScore(adapted, tailored.keywords).percent,
        missing: matchScore(adapted, tailored.keywords).missing,
      })
    } catch {
      setOutcome({ kind: 'error', text: MSG_NOT_UNDERSTOOD })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-label="Adapter à une offre" className="flex flex-col gap-4 rounded-[2rem] bg-white p-7 shadow-[0_30px_80px_rgba(0,0,0,0.6)]">
      <div className="flex items-center">
        <h2 className="flex items-center gap-2 text-2xl font-black italic tracking-tighter text-[#1B3A5C]"><Target size={22} className="text-[#C9A84C]" aria-hidden="true" />Adapter à une offre</h2>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Fermer" className="ml-auto rounded-full bg-stone-100 p-2 text-stone-600 transition hover:bg-stone-200"><X size={18} aria-hidden="true" /></button>
        )}
      </div>
      <label className="flex flex-col gap-2 text-[11px] font-black uppercase tracking-[0.2em] text-stone-400">
        Titre de l'offre
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Facultatif — sinon, première ligne de l'offre" className={field} />
      </label>
      <label className="flex flex-col gap-2 text-[11px] font-black uppercase tracking-[0.2em] text-stone-400">
        Texte de l'offre
        <textarea value={offer} onChange={(e) => setOffer(e.target.value)} placeholder="Collez ici l'annonce complète" className={`${field} h-48`} />
      </label>
      <p className="text-xs leading-relaxed text-stone-500">L'IA reformule le profil et les puces d'expérience avec les mots de l'offre, et ordonne les compétences déjà présentes. Rien n'est inventé, l'original reste intact.</p>
      <button type="button" disabled={busy} onClick={() => void run()}
        className={`${btnGold} self-start`}>
        {busy ? 'Adaptation…' : 'Adapter le CV'}
      </button>
      {outcome?.kind === 'error' && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{outcome.text}</p>}
      {outcome?.kind === 'info' && <p role="status" className="rounded-xl border border-[#C9A84C]/40 bg-[#C9A84C]/10 px-4 py-3 text-sm text-[#6b5420]">{outcome.text}</p>}
      {outcome?.kind === 'done' && (
        <div role="status" className="flex flex-col gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <p className="text-base font-black">Avant : {outcome.before} % → Après : {outcome.after} %</p>
          {outcome.missing.length > 0 ? (
            <div>
              <p>Mots-clés de l'offre absents du CV. À ajouter seulement si le client a vraiment cette compétence :</p>
              <ul className="mt-1 flex flex-wrap gap-1">
                {outcome.missing.map((k) => <li key={k} className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-stone-800 ring-1 ring-stone-300">{k}</li>)}
              </ul>
            </div>
          ) : (
            <p>Tous les mots-clés de l'offre figurent dans le CV.</p>
          )}
          <button type="button" onClick={() => onOpen(outcome.versionId)}
            className={`${btnGold} self-start`}>
            Ouvrir la version adaptée
          </button>
        </div>
      )}
    </section>
  )
}
