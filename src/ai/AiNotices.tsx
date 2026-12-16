import { useEffect, useState } from 'react'
import { onAiNotice } from './events'
import { dismissAiNotice, getAiNotices, type AiNotice } from './notices'

/** Bandeau : une demande IA mise en file est terminée, sa nouvelle version est prête. */
export function AiNotices({ onOpen }: { onOpen: (cvId: string) => void }) {
  const [notices, setNotices] = useState<AiNotice[]>([])
  useEffect(() => {
    let alive = true
    const load = () => void getAiNotices().then((n) => alive && setNotices(n))
    load()
    const off = onAiNotice(load)
    return () => {
      alive = false
      off()
    }
  }, [])
  if (notices.length === 0) return null
  return (
    <div className="fixed inset-x-0 top-0 z-50 flex flex-col gap-1 p-2 print:hidden">
      {notices.map((n) => (
        <div key={n.versionId} role="status" className="mx-auto flex w-full max-w-2xl items-center gap-3 rounded-md border border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-900 shadow-sm">
          <span className="flex-1">{n.message ?? `L'IA a terminé : nouvelle version « ${n.label} » prête`}</span>
          <button type="button" className="rounded bg-blue-700 px-3 py-1 font-medium text-white hover:bg-blue-800" onClick={() => { void dismissAiNotice(n.versionId); onOpen(n.message ? n.cvId : n.versionId) }}>
            {n.message ? 'Ouvrir le CV' : 'Ouvrir'}
          </button>
          <button type="button" aria-label="Fermer" className="px-2 text-blue-900 hover:text-blue-700" onClick={() => void dismissAiNotice(n.versionId)}>
            ×
          </button>
        </div>
      ))}
    </div>
  )
}
