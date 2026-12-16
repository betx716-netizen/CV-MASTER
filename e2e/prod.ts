import { expect, type Page } from '@playwright/test'

/** Version de production servie par `vite preview` (voir playwright.config.ts). */
export const PROD = 'http://localhost:4175'

/**
 * Connecte le poste sans passer par Supabase : écrit le compte et un abonnement valide dans IndexedDB
 * (mêmes clés que src/account/subscription.ts), puis recharge. À appeler sur une page de l'appli déjà chargée.
 */
export async function seedAccount(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Se connecter' }).waitFor() // base IndexedDB créée par l'appli
  const today = new Date().toISOString().slice(0, 10)
  await page.evaluate(async (serverDate) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('cv-cyber')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('meta', 'readwrite')
      tx.objectStore('meta').put({ key: 'account', value: { userId: 'u1', email: 'cyber@test.ci' } })
      tx.objectStore('meta').put({
        key: 'subscription',
        value: { paidUntil: '2099-12-31', lastServerDate: serverDate, cyberName: 'Cyber Test', dailyLimit: 30 },
      })
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  }, today)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Clients' })).toBeVisible()
}
