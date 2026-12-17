import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Download, Image as ImageIcon, MessageCircle, Share2 } from 'lucide-react'
import type { CV } from '../domain/cv'
import { btnDark } from '../ui/brand'
import { buildPdf, buildPng, canShareFiles, download, shareFile, whatsappUrl } from './share'

export const MSG_WA_HINT = 'Le PDF est téléchargé : joignez-le dans WhatsApp'
export const MSG_ATS_HINT = 'Pour les recruteurs en ligne, préférez Imprimer → Enregistrer au format PDF'

type Props = { cv: CV; disabled: boolean; cyberName?: string | null }

/** Bouton « Partager » : PDF image, partage système, WhatsApp, PNG. Tout est généré sur le poste. */
export function ShareMenu({ cv, disabled, cyberName }: Props) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const shareable = canShareFiles()

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(t)
  }, [toast])

  const run = (job: () => Promise<void>) => async () => {
    setOpen(false)
    setBusy(true)
    try { await job() } catch { setToast('Échec de la création du fichier, réessayez') } finally { setBusy(false) }
  }
  const items = [
    { label: 'Télécharger le PDF (image, pour WhatsApp)', icon: Download, act: run(async () => download(await buildPdf(cv))) },
    ...(shareable ? [{ label: 'Partager…', icon: Share2, act: run(async () => shareFile(await buildPdf(cv), cv, cyberName)) }] : []),
    {
      label: 'Envoyer par WhatsApp', icon: MessageCircle,
      act: run(async () => {
        const tab = window.open('about:blank', '_blank') // ouvert pendant le clic (anti-popup), rempli ensuite
        download(await buildPdf(cv))
        const url = whatsappUrl(cv, cyberName)
        if (tab) { tab.opener = null; tab.location.href = url } else window.open(url, '_blank', 'noopener')
        setToast(MSG_WA_HINT)
      }),
    },
    { label: "Télécharger l'image (PNG)", icon: ImageIcon, act: run(async () => download(await buildPng(cv))) },
  ]

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} disabled={disabled || busy} onClick={() => setOpen((o) => !o)}
        title={disabled ? "Remplissez le CV avant de partager" : undefined}
        className={`${btnDark} disabled:cursor-not-allowed disabled:opacity-50`}>
        <Share2 size={16} aria-hidden="true" />{busy ? 'Préparation…' : 'Partager'}<ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-50 mt-2 w-80 rounded-2xl border border-white/10 bg-[#111] p-1.5 shadow-2xl">
          {items.map(({ label, icon: Icon, act }) => (
            <button key={label} type="button" role="menuitem" disabled={disabled} onClick={() => void act()}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-white hover:bg-white/10 disabled:opacity-50">
              <Icon size={16} aria-hidden="true" className="shrink-0 text-[#E5C977]" />{label}
            </button>
          ))}
          <p className="border-t border-white/5 px-3 pb-1 pt-2 text-[11px] text-stone-400">{MSG_ATS_HINT}</p>
        </div>
      )}
      {toast && <div role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#C9A84C] px-4 py-2 text-sm font-bold text-black shadow-xl">{toast}</div>}
    </div>
  )
}
