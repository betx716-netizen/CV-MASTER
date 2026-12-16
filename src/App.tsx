import { useEffect, useState } from 'react'
import { AccountProvider, useAccount } from './account/AccountContext'
import { ClientsPage } from './app/ClientsPage'
import { Editor } from './editor/Editor'
import { Interview, type RephraseReply } from './interview/Interview'
import { runAi } from './ai/client'
import { AiNotices } from './ai/AiNotices'
import { ImportPanel } from './import/ImportPanel'
import { AdminPage } from './admin/AdminPage'
import { useOnline } from './app/online'

/** « Rendre pro » de l'entretien : appelle l'IA et traduit l'issue pour l'écran. */
async function rephraseForInterview(text: string, cvId: string): Promise<RephraseReply> {
  if (!text.trim()) return { message: "Écris d'abord une réponse à reformuler" }
  const out = await runAi('rephrase', { text }, cvId)
  if (out.kind === 'done') {
    const r = out.result as { text?: unknown }
    return typeof r?.text === 'string' ? { text: r.text } : { message: "L'IA n'a pas compris, vérifiez le texte" }
  }
  if (out.kind === 'quota') return { message: "IA épuisée pour aujourd'hui, reprise demain" }
  if (out.kind === 'queued') return { message: 'Hors ligne : demande mise en file. Une nouvelle version sera créée au retour du réseau' }
  return { message: out.message }
}

/** Écrans : fichier clients, éditeur du CV choisi, et entretien guidé (puis retour à l'éditeur). */
export default function App() {
  return (
    <AccountProvider>
      <Screens />
    </AccountProvider>
  )
}

function Screens() {
  const { aiEnabled, aiOffReason } = useAccount()
  useOnline() // vide la file IA au démarrage et à chaque retour du réseau
  const [admin, setAdmin] = useState(() => window.location.hash === '#/admin')
  useEffect(() => {
    const onHash = () => setAdmin(window.location.hash === '#/admin')
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const [cvId, setCvId] = useState<string | null>(null)
  const [guided, setGuided] = useState(false)
  const [importing, setImporting] = useState(false)
  /** Valeurs ajoutées par le dernier import, surlignées dans l'éditeur. */
  const [highlight, setHighlight] = useState<string[] | undefined>()
  /** Change à la fin de l'entretien pour que l'éditeur relise le CV enregistré. */
  const [round, setRound] = useState(0)
  const open = (id: string) => {
    setGuided(false)
    setImporting(false)
    setHighlight(undefined)
    setCvId(id)
  }
  let screen
  if (admin) screen = <AdminPage onBack={() => { window.location.hash = '' }} />
  else if (!cvId) screen = <ClientsPage onOpenCv={setCvId} />
  else if (importing)
    screen = (
      <ImportPanel
        key={cvId}
        cvId={cvId}
        onBack={() => setImporting(false)}
        onImported={(changed) => {
          setHighlight(changed)
          setImporting(false)
          setRound((n) => n + 1)
        }}
      />
    )
  else if (guided)
    screen = (
      <Interview
        key={cvId}
        cvId={cvId}
        onRephrase={aiEnabled ? (text) => rephraseForInterview(text, cvId) : undefined}
        disabledReason={aiOffReason}
        onDone={() => {
          setGuided(false)
          setRound((n) => n + 1)
        }}
      />
    )
  else screen = <Editor key={`${cvId}-${round}`} cvId={cvId} onBack={() => setCvId(null)} onGuided={() => setGuided(true)}
      onImport={() => { setHighlight(undefined); setImporting(true) }} onOpenCv={open} highlight={highlight} />
  return (
    <>
      <AiNotices onOpen={open} />
      {screen}
    </>
  )
}
