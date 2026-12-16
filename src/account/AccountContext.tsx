import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { graceDaysLeft, graceStatus, type SubscriptionStatus } from './grace'
import { getSession, MSG_NO_CYBER, MSG_SESSION_EXPIRED, refreshSubscription, signOut } from './session'
import { getAccount, getSubscription, onSubscriptionChange, saveAccount, type SubscriptionMeta } from './subscription'
import { db } from '../store/db'
import { setPendingCheck } from './checkGate'
import { LoginPage } from './LoginPage'
import { fetchIsAdmin } from '../admin/adminApi'

export const MSG_EXPIRED_BANNER = 'Abonnement expiré — contactez votre fournisseur pour le renouveler'
export const MSG_UNVERIFIED_BANNER = "Connexion requise pour vérifier l'abonnement"
export const graceMessage = (n: number): string => `Hors connexion — abonnement à vérifier sous ${n} jour(s)`

type Account = {
  /** 'unknown' : abonnement jamais vérifié sur ce poste (ou compte sans cyber). */
  status: SubscriptionStatus | 'unknown'
  /** false : abonnement expiré ou non vérifié, les actions IA sont désactivées. */
  aiEnabled: boolean
  /** Raison affichable quand l'IA est coupée par l'abonnement. */
  aiOffReason: string | null
  subscription: SubscriptionMeta | null
  /** Compte administrateur (Guy) : donne accès à l'espace Administration. Faux hors ligne. */
  isAdmin: boolean
  logout: () => void
}

const AccountContext = createContext<Account>({ status: 'unknown', aiEnabled: true, aiOffReason: null, subscription: null, isAdmin: false, logout: () => {} })
export const useAccount = (): Account => useContext(AccountContext)

/** Garde d'accès : connexion requise, bannières d'abonnement, drapeau « IA autorisée ». */
export function AccountProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [loggedIn, setLoggedIn] = useState(false)
  const [sub, setSub] = useState<SubscriptionMeta | null>(null)
  /** Vérification serveur réussie pendant cette session de l'appli. */
  const [verified, setVerified] = useState(false)
  const [noCyber, setNoCyber] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [now, setNow] = useState(() => new Date())

  const check = useCallback(async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return
    const r = await refreshSubscription()
    if (r === 'ok') {
      setVerified(true)
      setNoCyber(false)
    }
    if (r === 'no-cyber') setNoCyber(true)
    if (r === 'auth') {
      await signOut()
      setLoggedIn(false)
      setVerified(false)
      setSub(null)
      setNotice(MSG_SESSION_EXPIRED)
      return
    }
    setSub(await getSubscription())
    if (r === 'ok' || r === 'no-cyber') setIsAdmin(await fetchIsAdmin())
  }, [])

  useEffect(() => {
    let alive = true
    void (async () => {
      // « Connecté » = compte enregistré sur ce poste, sans dépendre d'un jeton encore valide (hors ligne).
      let account = await getAccount()
      // Reprise des postes connectés avant du compte local : une seule fois, jamais après une déconnexion.
      const migrated = (await db.meta.get('accountMigrated'))?.value === true
      if (!account && !migrated) {
        const session = await getSession() // poste connecté avant cette version
        if (session) {
          account = { userId: session.user.id, email: session.user.email ?? '' }
          await saveAccount(account)
        }
      }
      await db.meta.put({ key: 'accountMigrated', value: true })
      if (!alive) return
      setLoggedIn(!!account)
      setSub(await getSubscription())
      setReady(true)
      if (account) await check()
    })()
    const offSub = onSubscriptionChange(() => void getSubscription().then((s) => alive && setSub(s)))
    const tick = setInterval(() => setNow(new Date()), 60_000)
    const onOnline = () => setPendingCheck(check())
    window.addEventListener('online', onOnline)
    return () => {
      alive = false
      offSub()
      clearInterval(tick)
      window.removeEventListener('online', onOnline)
    }
  }, [check])

  const logout = useCallback(() => {
    void signOut().then(() => {
      setLoggedIn(false)
      setVerified(false)
      setNoCyber(false)
      setIsAdmin(false)
      setSub(null)
    })
  }, [])

  const value = useMemo<Account>(() => {
    let status: Account['status'] = 'unknown'
    if (sub && !noCyber) {
      status = graceStatus(sub.lastServerDate, sub.paidUntil, now)
      // Serveur joint à l'instant et abonnement échu : pas de grâce, elle ne sert qu'hors ligne.
      if (verified && status === 'grace' && sub.paidUntil < sub.lastServerDate) status = 'expired'
    }
    const aiOffReason = noCyber ? MSG_NO_CYBER : status === 'expired' ? MSG_EXPIRED_BANNER : status === 'unknown' ? MSG_UNVERIFIED_BANNER : null
    return { status, aiEnabled: aiOffReason === null, aiOffReason, subscription: sub, isAdmin, logout }
  }, [sub, now, verified, noCyber, isAdmin, logout])

  if (!ready) return <p className="p-8 text-slate-500">Chargement…</p>
  if (!loggedIn) {
    return <LoginPage notice={notice} onLoggedIn={() => { setLoggedIn(true); setVerified(true); void fetchIsAdmin().then(setIsAdmin); void getSubscription().then(setSub) }} />
  }

  return (
    <AccountContext.Provider value={value}>
      {value.aiOffReason && (
        <div role="alert" className="no-print bg-red-700 px-4 py-2 text-center text-sm font-medium text-white">{value.aiOffReason}</div>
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
