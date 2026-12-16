import { db } from '../store/db'

export type SubscriptionMeta = { paidUntil: string; lastServerDate: string; cyberName: string; dailyLimit: number }
/** Compte connecté sur ce poste (présence = « connecté », même hors ligne et jeton expiré). */
export type AccountMeta = { userId: string; email: string }

export async function getSubscription(): Promise<SubscriptionMeta | null> {
  return ((await db.meta.get('subscription'))?.value as SubscriptionMeta | undefined) ?? null
}
export async function getAccount(): Promise<AccountMeta | null> {
  return ((await db.meta.get('account'))?.value as AccountMeta | undefined) ?? null
}
export const saveAccount = async (a: AccountMeta): Promise<void> => void (await db.meta.put({ key: 'account', value: a }))

/** Déconnexion : compte, abonnement et compteur IA du poste sont effacés. */
export async function clearAccountData(): Promise<void> {
  await db.meta.bulkDelete(['account', 'subscription', 'aiUsage'])
  emit()
}

const validDay = (d: string | null | undefined): d is string => !!d && !Number.isNaN(Date.parse(d.slice(0, 10)))

/** Vérification serveur réussie : enregistre l'abonnement. lastServerDate ne recule jamais (transaction unique). */
export async function storeVerifiedSubscription(meta: SubscriptionMeta): Promise<void> {
  await db.transaction('rw', db.meta, async () => {
    const prev = (await db.meta.get('subscription'))?.value as SubscriptionMeta | undefined
    const last = prev && prev.lastServerDate > meta.lastServerDate ? prev.lastServerDate : meta.lastServerDate
    await db.meta.put({ key: 'subscription', value: { ...meta, lastServerDate: last } })
  })
  emit()
}

/** Date serveur reçue d'une réponse /ai : fait avancer lastServerDate (jamais en arrière), sans toucher au reste. */
export async function advanceServerDate(date: string | null | undefined): Promise<void> {
  if (!validDay(date)) return
  const d = date.slice(0, 10)
  const moved = await db.transaction('rw', db.meta, async () => {
    const prev = (await db.meta.get('subscription'))?.value as SubscriptionMeta | undefined
    if (!prev || d <= prev.lastServerDate) return false
    await db.meta.put({ key: 'subscription', value: { ...prev, lastServerDate: d } })
    return true
  })
  if (moved) emit()
}

const listeners = new Set<() => void>()
export const onSubscriptionChange = (l: () => void): (() => void) => (listeners.add(l), () => listeners.delete(l))
function emit(): void {
  for (const l of listeners) l()
}
