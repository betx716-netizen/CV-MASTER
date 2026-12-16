import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { setAccessTokenProvider } from '../ai/client'
import { fetchIsAdmin } from '../admin/adminApi'
import { clearAccountData, saveAccount, storeVerifiedSubscription } from './subscription'

export const MSG_BAD_LOGIN = 'E-mail ou mot de passe incorrect'
export const MSG_LOGIN_OFFLINE = 'Connexion impossible : vérifiez internet puis réessayez'
export const MSG_LOGIN_FIELDS = 'Entrez votre email et votre mot de passe'
export const MSG_LOGIN_OTHER = 'Connexion refusée pour le moment — réessayez dans un instant'
export const MSG_SESSION_EXPIRED = 'Session expirée, reconnectez-vous'
export const MSG_NO_CYBER = "Aucun cyber n'est associé à ce compte — contactez votre fournisseur"

let client: Promise<SupabaseClient> | null = null

/** Client unique, chargé à la demande (hors du bundle initial) ; la session reste dans localStorage. */
export function getSupabase(): Promise<SupabaseClient> {
  client ??= import('@supabase/supabase-js').then(({ createClient }) => {
    const sb = createClient(import.meta.env.VITE_SUPABASE_URL ?? '', import.meta.env.VITE_SUPABASE_ANON_KEY ?? '', {
      auth: { persistSession: true, autoRefreshToken: true },
    })
    return sb
  })
  return client
}

/** Jeton pour /ai : null hors ligne ou session absente. */
setAccessTokenProvider(async () => (await getSession())?.access_token ?? null)

export async function getSession(): Promise<Session | null> {
  try {
    return (await (await getSupabase()).auth.getSession()).data.session
  } catch {
    return null
  }
}

/**
 * Connexion email + mot de passe, puis première vérification de l'abonnement.
 * Renvoie un message d'erreur en français, ou null si tout est bon.
 */
export async function signIn(email: string, password: string): Promise<string | null> {
  if (!email.trim() || !password) return MSG_LOGIN_FIELDS
  try {
    const sb = await getSupabase()
    const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password })
    if (error) {
      if (/fetch|network|offline/i.test(error.message)) return MSG_LOGIN_OFFLINE
      if (/invalid|credentials/i.test(error.message) || error.status === 400) return MSG_BAD_LOGIN
      return MSG_LOGIN_OTHER
    }
    await saveAccount({ userId: data?.user?.id ?? '', email: data?.user?.email ?? email.trim() })
    if ((await refreshSubscription()) === 'no-cyber') {
      // Un administrateur sans cyber (Guy) garde sa session : il passe par l'espace Administration.
      if (await fetchIsAdmin()) return null
      await signOut()
      return MSG_NO_CYBER
    }
    return null
  } catch {
    return MSG_LOGIN_OFFLINE
  }
}

export async function signOut(): Promise<void> {
  try {
    await (await getSupabase()).auth.signOut({ scope: 'local' }) // local : la session est retirée même hors ligne
  } catch {
    // hors ligne : on efface tout de même ce poste
  }
  await clearAccountData()
}

/** Réponse serveur qui dit « jeton absent/invalide » (et non une panne réseau). */
function isAuthRefusal(e: { code?: string; status?: number }): boolean {
  return e.status === 401 || e.status === 403 || e.code === 'PGRST301' || e.code === 'PGRST303' || e.code === '42501'
}

/**
 * Lit la date serveur (RPC server_today), le cyber et l'abonnement, et les enregistre (db.meta « subscription »).
 * 'auth' = session refusée par le serveur (à reconnecter). 'offline' = serveur injoignable : l'ancien état est conservé. 'no-cyber' = compte sans cyber.
 */
export async function refreshSubscription(): Promise<'ok' | 'offline' | 'no-cyber' | 'auth'> {
  try {
    const sb = await getSupabase()
    const { data: today, error: e0 } = await sb.rpc('server_today')
    if (e0 && isAuthRefusal(e0)) return 'auth'
    if (e0 || typeof today !== 'string') return 'offline'
    // Un admin voit tous les cybers (RLS) : on se limite à celui dont l'utilisateur est propriétaire.
    const uid = (await getSession())?.user.id
    let q = sb.from('cybers').select('id, name, daily_ai_limit')
    if (uid) q = q.eq('owner_user_id', uid)
    const { data: cyber, error } = await q.limit(1).maybeSingle()
    if (error) return 'offline'
    if (!cyber) return 'no-cyber'
    const { data: sub, error: e2 } = await sb.from('subscriptions').select('paid_until').eq('cyber_id', cyber.id).maybeSingle()
    if (e2) return 'offline'
    await storeVerifiedSubscription({
      paidUntil: sub?.paid_until ?? '1970-01-01',
      lastServerDate: today.slice(0, 10),
      cyberName: cyber.name,
      dailyLimit: cyber.daily_ai_limit,
    })
    return 'ok'
  } catch {
    return 'offline'
  }
}

