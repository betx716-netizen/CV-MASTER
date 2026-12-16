/** Vérification abonnement/session en cours : la file IA l'attend pour partir avec un jeton à jour. */
let pending: Promise<unknown> | null = null

export function setPendingCheck(p: Promise<unknown>): void {
  const tracked: Promise<unknown> = p.catch(() => {}).finally(() => {
    if (pending === tracked) pending = null
  })
  pending = tracked
}

export const awaitPendingCheck = async (): Promise<void> => void (await pending)
