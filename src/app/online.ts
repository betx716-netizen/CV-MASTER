import { useEffect, useSyncExternalStore } from 'react'
import { flushQueue } from '../ai/queue'
import { awaitPendingCheck } from '../account/checkGate'
import { getAccount } from '../account/subscription'
import { db } from '../store/db'

const FLUSH_DELAY_MS = 500

function subscribe(onChange: () => void): () => void {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}
const getOnline = (): boolean => navigator.onLine

let timer: ReturnType<typeof setTimeout> | undefined
/** Anti-rebond commun à tous les composants : un seul vidage même si le réseau clignote. */
function scheduleFlush(): void {
  clearTimeout(timer)
  timer = setTimeout(() => {
    // Après la vérification d'abonnement/session lancée au même retour du réseau (jeton rafraîchi).
    if (navigator.onLine) void awaitPendingCheck().then(() => (navigator.onLine ? flushQueue() : undefined))
  }, FLUSH_DELAY_MS)
}

let startChecked = false
/** Au démarrage de l'appli : s'il y a du réseau et des demandes IA en attente (laissées par une session précédente), on les envoie. */
async function flushPendingAtStart(): Promise<void> {
  if (startChecked) return
  // Hors ligne ou déconnecté : on ne marque pas « fait », le prochain montage (après connexion) ou le retour du réseau réessaie.
  if (!navigator.onLine || !(await getAccount())) return
  startChecked = true
  if ((await db.aiJobs.where('status').equals('pending').count()) > 0) scheduleFlush()
}

/** État du réseau. Au retour du réseau (et au démarrage s'il reste des demandes en attente), la file IA est vidée. */
export function useOnline(): boolean {
  const online = useSyncExternalStore(subscribe, getOnline)
  useEffect(() => {
    void flushPendingAtStart()
    const onOnline = () => scheduleFlush()
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [])
  return online
}
