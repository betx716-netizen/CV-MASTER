import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { graceDaysLeft, graceStatus, type SubscriptionStatus } from './grace'
import { getSession, getSupabase, refreshSubscription, signOut } from './session'
import { getSubscription, onSubscriptionChange, type SubscriptionMeta } from './subscription'
import { LoginPage } from './LoginPage'

export const MSG_EXPIRED_BANNER = 'Abonnement expiré — contactez votre fournisseur pour le renouveler'
export const graceMessage = (n: number): string => `Hors connexion — abonnement à vérifier sous ${n} jour(s)`

type Account = {
  status: SubscriptionStatus | 'unknown'
  /** false : abonnement expiré, les actions IA sont désactivées. */
  aiEnabled: boolean
  subscription: SubscriptionMeta | null
  logout: () => void
}

const AccountContext = createContext<Account>({ status: 'unknown', aiEnabled: true, subscription: null, logout: () => {} })
export const useAccount = (): Account => useContext(AccountContext)

/** Garde d'accès : connexion requise, bannières d'abonnement, drapeau « IA autorisée ». */
export function AccountProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [loggedIn, setLoggedIn] = useState(false)
  const [sub, setSub] = useState<SubscriptionMeta | null>(null)
  /** Vérification serveur réussie pendant cette session de l'appli. */
  const [verified, setVerified] = useState(false)
  const [now, setNow] = useState(() => new Date())

  const check = useCallback(async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return
    if ((await refreshSubscription()) === 'ok') setVerified(true)
    setSub(await getSubscription())
  }, [])

  useEffect(() => {
    let alive = true
    void (async () => {
      const session = await getSession()
      if (!alive) return
      setLoggedIn(!!session)
      setSub(await getSubscription())
      setReady(true)
      if (session) await check()
    })()
    const { data } = getSupabase().auth.onAuthStateChange((_event, session) => {
      setLoggedIn(!!session)
      if (session) void check()
    })
    const offSub = onSubscriptionChange(() => void getSubscription().then((s) => alive && setSub(s)))
    const tick = setInterval(() => setNow(new Date()), 60_000)
    const onOnline = () => void check()
    window.addEventListener('online', onOnline)
    return () => {
      alive = false
      data.subscription.unsubscribe()
      offSub()
      clearInterval(tick)
      window.removeEventListener('online', onOnline)
    }
  }, [check])

  const value = useMemo<Account>(() => {
    let status: Account['status'] = 'unknown'
    if (sub) {
      status = graceStatus(sub.lastServerDate, sub.paidUntil, now)
      // Serveur joint à l'instant et abonnement échu : pas de grâce, elle ne sert qu'hors ligne.
      if (verified && status === 'grace' && sub.paidUntil < sub.lastServerDate) status = 'expired'
    }
    return { status, aiEnabled: status !== 'expired', subscription: sub, logout: () => void signOut().then(() => setLoggedIn(false)) }
  }, [sub, now, verified])

  if (!ready) return <p className="p-8 text-slate-500">Chargement…</p>
  if (!loggedIn) return <LoginPage />

  return (
    <AccountContext.Provider value={value}>
      {value.status === 'expired' && (
        <div role="alert" className="no-print bg-red-700 px-4 py-2 text-center text-sm font-medium text-white">{MSG_EXPIRED_BANNER}</div>
      )}
      {value.status === 'grace' && sub && (
        <div role="status" className="no-print bg-amber-100 px-4 py-2 text-center text-sm font-medium text-amber-900">
          {graceMessage(graceDaysLeft(sub.lastServerDate, now))}
        </div>
      )}
      {children}
    </AccountContext.Provider>
  )
}
