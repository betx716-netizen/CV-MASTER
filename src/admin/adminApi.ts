import { getSupabase } from '../account/session'

export type AdminCyber = {
  id: string
  name: string
  owner_email: string | null
  paid_until: string | null
  daily_ai_limit: number
  used_today: number
}

/** Message d'erreur serveur lisible (les fonctions SQL lèvent déjà des messages en français). */
function fail(error: { message?: string }): never {
  throw new Error(error.message || 'Action impossible pour le moment')
}

/** Vrai seulement si le serveur répond « admin » ; toute autre issue (hors ligne, erreur) donne faux. */
export async function fetchIsAdmin(): Promise<boolean> {
  try {
    const { data, error } = await (await getSupabase()).rpc('is_admin')
    return !error && data === true
  } catch {
    return false
  }
}

export async function listCybers(): Promise<AdminCyber[]> {
  const { data, error } = await (await getSupabase()).rpc('admin_list_cybers')
  if (error) fail(error)
  return (data ?? []) as AdminCyber[]
}

export async function createCyber(name: string, email: string): Promise<void> {
  const { error } = await (await getSupabase()).rpc('admin_create_cyber', { p_name: name, p_email: email })
  if (error) fail(error)
}

export async function extendCyber(cyberId: string, months: number): Promise<void> {
  const { error } = await (await getSupabase()).rpc('admin_extend', { p_cyber: cyberId, p_months: months })
  if (error) fail(error)
}

export async function setCyberLimit(cyberId: string, limit: number): Promise<void> {
  const { error } = await (await getSupabase()).rpc('admin_set_limit', { p_cyber: cyberId, p_limit: limit })
  if (error) fail(error)
}
