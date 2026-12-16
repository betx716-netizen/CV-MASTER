import { useEffect, useState } from 'react'
import { Sparkles, X } from 'lucide-react'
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
    <div className="no-print fixed right-4 top-4 z-50 flex w-full max-w-md flex-col gap-2 print:hidden">
      {notices.map((n) => (
        <div key={n.versionId} role="status" className="flex w-full items-center gap-3 rounded-2xl border border-[#C9A84C]/40 bg-[#0d0d0d]/95 px-4 py-3 text-sm text-stone-200 shadow-[0_20px_50px_rgba(0,0,0,0.6)] backdrop-blur">
          <Sparkles size={18} className="shrink-0 text-[#C9A84C]" aria-hidden="true" />
          <span className="flex-1">{n.message ?? `L'IA a terminé : nouvelle version « ${n.label} » prête`}</span>
          <button type="button" className="shrink-0 rounded-xl bg-gradient-to-br from-[#C9A84C] to-[#9A7B2C] px-3 py-1.5 text-xs font-black uppercase tracking-wider text-black hover:brightness-110" onClick={() => { void dismissAiNotice(n.versionId); onOpen(n.message ? n.cvId : n.versionId) }}>
            {n.message ? 'Ouvrir le CV' : 'Ouvrir'}
          </button>
          <button type="button" aria-label="Fermer" className="rounded-full p-1 text-stone-500 hover:bg-white/10 hover:text-white" onClick={() => void dismissAiNotice(n.versionId)}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  )
}
