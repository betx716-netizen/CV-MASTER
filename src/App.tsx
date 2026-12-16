import { useState } from 'react'
import { ClientsPage } from './app/ClientsPage'
import { Editor } from './editor/Editor'
import { Interview } from './interview/Interview'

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
        onDone={() => {
          setGuided(false)
          setRound((n) => n + 1)
        }}
      />
    )
  return <Editor key={`${cvId}-${round}`} cvId={cvId} onBack={() => setCvId(null)} onGuided={() => setGuided(true)} />
}
