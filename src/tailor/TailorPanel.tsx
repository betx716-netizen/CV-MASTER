import { useState } from 'react'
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

const field = 'w-full rounded-md border border-slate-300 bg-white p-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-200'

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
    <section aria-label="Adapter à une offre" className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-lg">
      <div className="flex items-center">
        <h2 className="text-base font-semibold text-slate-900">Adapter à une offre</h2>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Fermer" className="ml-auto px-2 text-slate-600 hover:text-slate-900">×</button>
        )}
      </div>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
        Titre de l'offre
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Facultatif — sinon, première ligne de l'offre" className={field} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
        Texte de l'offre
        <textarea value={offer} onChange={(e) => setOffer(e.target.value)} placeholder="Collez ici l'annonce complète" className={`${field} h-48`} />
      </label>
      <p className="text-xs text-slate-600">L'IA reformule le profil et les puces d'expérience avec les mots de l'offre, et ordonne les compétences déjà présentes. Rien n'est inventé, l'original reste intact.</p>
      <button type="button" disabled={busy} onClick={() => void run()}
        className="self-start rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50">
        {busy ? 'Adaptation…' : 'Adapter le CV'}
      </button>
      {outcome?.kind === 'error' && <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-800">{outcome.text}</p>}
      {outcome?.kind === 'info' && <p role="status" className="rounded-md bg-blue-50 p-2 text-sm text-blue-900">{outcome.text}</p>}
      {outcome?.kind === 'done' && (
        <div role="status" className="flex flex-col gap-2 rounded-md bg-green-50 p-3 text-sm text-green-900">
          <p className="font-semibold">Avant : {outcome.before} % → Après : {outcome.after} %</p>
          {outcome.missing.length > 0 ? (
            <div>
              <p>Mots-clés de l'offre absents du CV. À ajouter seulement si le client a vraiment cette compétence :</p>
              <ul className="mt-1 flex flex-wrap gap-1">
                {outcome.missing.map((k) => <li key={k} className="rounded bg-white px-2 py-0.5 text-slate-800 ring-1 ring-slate-300">{k}</li>)}
              </ul>
            </div>
          ) : (
            <p>Tous les mots-clés de l'offre figurent dans le CV.</p>
          )}
          <button type="button" onClick={() => onOpen(outcome.versionId)}
            className="self-start rounded-md bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800">
            Ouvrir la version adaptée
          </button>
        </div>
      )}
    </section>
  )
}
