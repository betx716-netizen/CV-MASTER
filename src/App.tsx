import { useState } from 'react'
import { ClientsPage } from './app/ClientsPage'
import { Editor } from './editor/Editor'

/** Deux écrans : fichier clients, puis éditeur du CV choisi. */
export default function App() {
  const [cvId, setCvId] = useState<string | null>(null)
  return cvId ? <Editor key={cvId} cvId={cvId} onBack={() => setCvId(null)} /> : <ClientsPage onOpenCv={setCvId} />
}
