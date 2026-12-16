import { db } from '../store/db'

export type SubscriptionMeta = { paidUntil: string; lastServerDate: string; cyberName: string; dailyLimit: number }

export async function getSubscription(): Promise<SubscriptionMeta | null> {
  return ((await db.meta.get('subscription'))?.value as SubscriptionMeta | undefined) ?? null
}

export async function saveSubscription(s: SubscriptionMeta): Promise<void> {
  await db.meta.put({ key: 'subscription', value: s })
  emit()
}

export async function clearSubscription(): Promise<void> {
  await db.meta.delete('subscription')
  emit()
}

/** Date serveur la plus récente vue avant que l'abonnement soit lu (ex. pendant la connexion). */
let pendingServerDate = ''

/** Enregistre une date serveur (AAAA-MM-JJ) ; ne recule jamais. */
export async function noteServerDate(date: string | null | undefined): Promise<void> {
  const d = date?.slice(0, 10)
  if (!d || Number.isNaN(Date.parse(d))) return
  if (d > pendingServerDate) pendingServerDate = d
  const sub = await getSubscription()
  if (sub && d > sub.lastServerDate) await saveSubscription({ ...sub, lastServerDate: d })
}

export const latestServerDate = (): string => pendingServerDate

/** Date serveur d'une réponse HTTP (en-tête Date) au format AAAA-MM-JJ. */
export function serverDateFromHeader(header: string | null): string | null {
  if (!header) return null
  const t = Date.parse(header)
  return Number.isNaN(t) ? null : new Date(t).toISOString().slice(0, 10)
}

const listeners = new Set<() => void>()
export const onSubscriptionChange = (l: () => void): (() => void) => (listeners.add(l), () => listeners.delete(l))
function emit(): void {
  for (const l of listeners) l()
}
