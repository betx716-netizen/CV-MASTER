import { useState } from 'react'
import { ClientsPage } from './app/ClientsPage'
import { Editor } from './editor/Editor'
import { Interview, type RephraseReply } from './interview/Interview'
import { runAi } from './ai/client'

/** « Rendre pro » de l'entretien : appelle l'IA et traduit l'issue pour l'écran. */
async function rephraseForInterview(text: string, cvId: string): Promise<RephraseReply> {
  if (!text.trim()) return { message: "Écris d'abord une réponse à reformuler" }
  const out = await runAi('rephrase', { text }, cvId)
  if (out.kind === 'done') {
    const r = out.result as { text?: unknown }
    return typeof r?.text === 'string' ? { text: r.text } : { message: "L'IA n'a pas compris, vérifiez le texte" }
  }
  if (out.kind === 'quota') return { message: "IA épuisée pour aujourd'hui, reprise demain" }
  if (out.kind === 'queued') return { message: 'Hors ligne : demande mise en file, elle partira au retour du réseau' }
  return { message: out.message }
}

/** Écrans : fichier clients, éditeur du CV choisi, et entretien guidé (puis retour à l'éditeur). */
export default function App() {
  const [cvId, setCvId] = useState<string | null>(null)
  const [guided, setGuided] = useState(false)
  /** Change à la fin de l'entretien pour que l'éditeur relise le CV enregistré. */
  const [round, setRound] = useState(0)
  if (!cvId) return <ClientsPage onOpenCv={setCvId} />
  if (guided)
    return (
      <Interview
        key={cvId}
        cvId={cvId}
        onRephrase={(text) => rephraseForInterview(text, cvId)}
        onDone={() => {
          setGuided(false)
          setRound((n) => n + 1)
        }}
      />
    )
  return <Editor key={`${cvId}-${round}`} cvId={cvId} onBack={() => setCvId(null)} onGuided={() => setGuided(true)} />
}
