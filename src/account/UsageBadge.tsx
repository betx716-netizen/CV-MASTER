import { useEffect, useState } from 'react'
import { getAiUsage, type AiUsage } from '../ai/client'
import { onAiUsage } from '../ai/events'
import { useOnline } from '../app/online'
import { useAccount } from './AccountContext'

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
  return (
    <span data-testid="usage-badge" title="Actions IA utilisées aujourd'hui par votre cyber"
      className="rounded-full border border-slate-300 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700">
      {text}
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
        <span role="status" className="rounded-full border border-amber-400 bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
          Hors connexion
        </span>
      )}
      <UsageBadge />
      {isAdmin && (
        <a href="#/admin" className="rounded-md px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100">Administration</a>
      )}
      <button type="button" onClick={logout} className="rounded-md px-2 py-1 text-xs text-slate-600 hover:bg-slate-100">
        Se déconnecter
      </button>
    </span>
  )
}
