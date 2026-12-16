import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'
import { setAccessTokenProvider } from '../ai/client'
import { clearSubscription, getSubscription, latestServerDate, noteServerDate, saveSubscription, serverDateFromHeader, type SubscriptionMeta } from './subscription'

export const MSG_BAD_LOGIN = 'Email ou mot de passe incorrect'
export const MSG_LOGIN_OFFLINE = 'Connexion impossible : vérifiez internet puis réessayez'
export const MSG_LOGIN_FIELDS = 'Entrez votre email et votre mot de passe'
export const MSG_NO_CYBER = "Aucun cyber n'est associé à ce compte — contactez votre fournisseur"

let client: SupabaseClient | null = null

/** Client unique ; la session est conservée par supabase-js (localStorage) pour rester connecté hors ligne. */
export function getSupabase(): SupabaseClient {
  if (!client) {
    client = createClient(import.meta.env.VITE_SUPABASE_URL ?? '', import.meta.env.VITE_SUPABASE_ANON_KEY ?? '', {
      auth: { persistSession: true, autoRefreshToken: true },
      global: {
        // Chaque réponse Supabase donne la date serveur (en-tête Date).
        fetch: async (input, init) => {
          const res = await fetch(input, init)
          await noteServerDate(serverDateFromHeader(res.headers.get('Date')))
          return res
        },
      },
    })
    setAccessTokenProvider(async () => (await getSession())?.access_token ?? null)
  }
  return client
}

export async function getSession(): Promise<Session | null> {
  try {
    return (await getSupabase().auth.getSession()).data.session
  } catch {
    return null
  }
}

/** Connexion email + mot de passe. Renvoie un message d'erreur en français, ou null si OK. */
export async function signIn(email: string, password: string): Promise<string | null> {
  if (!email.trim() || !password) return MSG_LOGIN_FIELDS
  try {
    const { error } = await getSupabase().auth.signInWithPassword({ email: email.trim(), password })
    if (!error) return null
    return /fetch|network|offline/i.test(error.message) ? MSG_LOGIN_OFFLINE : MSG_BAD_LOGIN
  } catch {
    return MSG_LOGIN_OFFLINE
  }
}

export async function signOut(): Promise<void> {
  try {
    await getSupabase().auth.signOut()
  } catch {
    // hors ligne : la session locale est tout de même effacée ci-dessous
  }
  await clearSubscription()
}

/**
 * Lit le cyber et l'abonnement du compte et les enregistre (db.meta « subscription »).
 * Renvoie 'ok', 'offline' (réseau/serveur injoignable : on garde l'ancien état) ou 'no-cyber'.
 */
export async function refreshSubscription(): Promise<'ok' | 'offline' | 'no-cyber'> {
  const sb = getSupabase()
  try {
    const { data: cyber, error } = await sb.from('cybers').select('id, name, daily_ai_limit').limit(1).maybeSingle()
    if (error) return 'offline'
    if (!cyber) return 'no-cyber'
    const { data: sub, error: e2 } = await sb.from('subscriptions').select('paid_until').eq('cyber_id', cyber.id).maybeSingle()
    if (e2) return 'offline'
    const previous = (await getSubscription())?.lastServerDate ?? ''
    const meta: SubscriptionMeta = {
      paidUntil: sub?.paid_until ?? '1970-01-01',
      lastServerDate: latestServerDate() > previous ? latestServerDate() : previous, // jamais en arrière
      cyberName: cyber.name,
      dailyLimit: cyber.daily_ai_limit,
    }
    if (!latestServerDate()) return 'offline' // pas de date serveur : vérification non prouvée
    await saveSubscription(meta)
    return 'ok'
  } catch {
    return 'offline'
  }
}
