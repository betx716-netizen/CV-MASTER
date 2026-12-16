import { useEffect, useState } from 'react'
import { getAiUsage, type AiUsage } from '../ai/client'
import { onAiUsage } from '../ai/events'
import { useOnline } from '../app/online'
import { useAccount } from './AccountContext'
import { LogOut, Shield, Sparkles, WifiOff } from 'lucide-react'
import { btnGhost } from '../ui/brand'

/** Compteur IA du jour : « 12/30 aujourd'hui », ou « IA : —/30 » tant qu'aucun appel n'a eu lieu aujourd'hui. */
export function UsageBadge() {
  const { subscription } = useAccount()
  const [usage, setUsage] = useState<AiUsage | null>(null)

  useEffect(() => {
    let alive = true
    const load = () => void getAiUsage().then((u) => alive && setUsage(u))
    load()
    const off = onAiUsage(load)
    return () => {
      alive = false
      off()
    }
  }, [])

  // Le décompte d'un jour précédent ne compte plus : remise à zéro à minuit (date serveur).
  const today = subscription?.lastServerDate
  const current = usage && (!today || usage.serverDate >= today) ? usage : null
  const limit = current?.limit ?? subscription?.dailyLimit
  const text = current ? `${current.used}/${current.limit} aujourd'hui` : `IA : —/${limit ?? '—'}`
  const pct = current && current.limit > 0 ? Math.min(100, (current.used / current.limit) * 100) : 0
  const low = pct >= 85
  return (
    <span title="Actions IA utilisées aujourd'hui par votre cyber"
      className="inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/5 py-1 pl-2.5 pr-3">
      <Sparkles size={14} className="text-[#C9A84C]" aria-hidden="true" />
      <span className="flex flex-col gap-1">
        <span className="text-[11px] font-bold leading-none text-stone-200">
          <span data-testid="usage-badge">{text}</span>
          <span className="ml-1 font-black uppercase tracking-widest text-stone-500">IA</span>
        </span>
        <span aria-hidden="true" className="block h-1 w-24 overflow-hidden rounded-full bg-white/10">
          <span className={`block h-full rounded-full ${low ? 'bg-amber-400' : 'bg-gradient-to-r from-[#9A7B2C] to-[#E5C977]'}`} style={{ width: `${pct}%` }} />
        </span>
      </span>
    </span>
  )
}

/** Compteur IA + déconnexion, affichés dans l'en-tête de chaque écran. */
export function AccountBar() {
  const { logout, isAdmin } = useAccount()
  const online = useOnline()
  return (
    <span className="no-print flex items-center gap-2">
      {!online && (
        <span role="status" className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-xs font-bold text-amber-200">
          <WifiOff size={13} aria-hidden="true" />
          Hors connexion
        </span>
      )}
      <UsageBadge />
      {isAdmin && (
        <a href="#/admin" className={btnGhost}><Shield size={14} aria-hidden="true" />Administration</a>
      )}
      <button type="button" onClick={logout} title="Se déconnecter" className={btnGhost}>
        <LogOut size={14} aria-hidden="true" />Se déconnecter
      </button>
    </span>
  )
}
