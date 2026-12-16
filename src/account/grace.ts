export type SubscriptionStatus = 'active' | 'grace' | 'expired'

/** Jours de grâce hors ligne après la dernière vérification serveur réussie. */
export const GRACE_DAYS = 3

const DAY_MS = 86_400_000
const dayNumber = (isoDate: string): number => Math.floor(Date.parse(`${isoDate.slice(0, 10)}T00:00:00Z`) / DAY_MS)
const utcDay = (d: Date): string => d.toISOString().slice(0, 10)

/**
 * Statut de l'abonnement, calculé sur la dernière date SERVEUR reçue (jamais sur l'horloge seule).
 * Une horloge locale antérieure à cette date (PC reculé) est traitée comme expirée.
 * Dates au format AAAA-MM-JJ, jours UTC (minuit Abidjan).
 */
export function graceStatus(lastServerDate: string, paidUntil: string, nowLocal: Date): SubscriptionStatus {
  const today = utcDay(nowLocal)
  if (Number.isNaN(Date.parse(lastServerDate)) || Number.isNaN(Date.parse(paidUntil))) return 'expired'
  if (today < lastServerDate.slice(0, 10)) return 'expired'
  if (paidUntil.slice(0, 10) >= today) return 'active'
  return dayNumber(today) - dayNumber(lastServerDate) < GRACE_DAYS ? 'grace' : 'expired'
}

/** Jours de grâce restants (1 à 3) ; 0 si la grâce est terminée. */
export function graceDaysLeft(lastServerDate: string, nowLocal: Date): number {
  return Math.max(0, GRACE_DAYS - (dayNumber(utcDay(nowLocal)) - dayNumber(lastServerDate)))
}
