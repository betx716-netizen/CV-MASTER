import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { PROD, seedAccount } from './prod'

test.describe('précache (service worker généré)', () => {
  const sw = readFileSync('dist/sw.js', 'utf8')
  const precached = [...sw.matchAll(/\{url:"([^"]+)"/g)].map((m) => m[1])

  test("la coque de l'appli est précachée, pas pdf.js / mammoth / le worker pdf", () => {
    expect(precached).toContain('index.html')
    expect(precached.some((u) => /^assets\/app-.+\.js$/.test(u))).toBe(true)
    expect(precached.some((u) => /^assets\/.+\.css$/.test(u))).toBe(true)
    expect(precached.filter((u) => /chunk-|\.mjs$|pdf|mammoth/i.test(u))).toEqual([])
  })

  test('les appels serveur (/functions, /rest, /auth) sont en NetworkOnly, les chunks lourds en CacheFirst', () => {
    expect(sw).toMatch(/NetworkOnly/)
    expect(sw).toMatch(/CacheFirst/)
    expect(sw).toContain('lazy-assets')
  })
})

test("hors ligne : ouvrir l'appli, créer un client, remplir et imprimer ; IA en attente puis terminée au retour du réseau", async ({ context, page }, info) => {
  // Réponse du faux serveur IA, utilisée quand le réseau revient.
  let aiCalls = 0
  await context.route('**/functions/v1/ai', async (route) => {
    aiCalls++
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        result: { profile: 'Texte IA qui ne doit jamais remplacer la saisie', skills: ['Tableur Excel', 'Anglais courant'] },
        used: 1,
        limit: 30,
        serverDate: new Date().toISOString().slice(0, 10),
      }),
    })
  })

  // 1. Premier chargement en ligne : le service worker installe le précache et prend le contrôle.
  await page.goto(`${PROD}/`)
  await seedAccount(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  const cached = await page.evaluate(async () => {
    const names = await caches.keys()
    const keys: string[] = []
    for (const n of names) for (const r of await (await caches.open(n)).keys()) keys.push(new URL(r.url).pathname)
    return keys
  })
  expect(cached.some((u) => /^\/assets\/app-.+\.js$/.test(u))).toBe(true)
  expect(cached.filter((u) => /chunk-(pdf|lib)|\.mjs$/.test(u))).toEqual([]) // pdf.js, mammoth, worker : pas avant la première utilisation

  // 2. Hors ligne : rechargement complet de la page, servie par le cache.
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Clients' })).toBeVisible()
  await expect(page.getByText('Hors connexion', { exact: true })).toBeVisible()

  // 3. Créer un client et remplir son CV.
  await page.getByRole('button', { name: '+ Nouveau client' }).click()
  await page.getByLabel('Nom complet').fill('Aya Kouassi')
  await page.getByLabel('Téléphone').fill('0708123456')
  await page.getByRole('button', { name: 'Créer et ouvrir le CV' }).click()
  await expect(page.getByLabel('Prénom')).toHaveValue('Aya')
  await page.getByLabel('Profil', { exact: true }).fill("Assistante de gestion, trois ans d'expérience en logistique.")
  await expect(page.getByRole('status').filter({ hasText: 'Enregistré' })).toBeVisible()
  await expect(page.getByTestId('apercu')).toContainText('Aya')
  await expect(page.getByTestId('apercu')).toContainText(/kouassi/i)

  // 4. Imprimer et exporter en PDF (window.print est remplacé pour enregistrer les appels).
  await page.evaluate(() => {
    const w = window as unknown as { __prints: string[] }
    w.__prints = []
    window.print = () => void w.__prints.push(document.title)
  })
  await page.getByRole('button', { name: 'Imprimer' }).click()
  await page.getByRole('button', { name: 'PDF' }).click()
  const prints = await page.evaluate(() => (window as unknown as { __prints: string[] }).__prints)
  expect(prints).toEqual(['CV Cyber', 'CV_Kouassi_Aya']) // Imprimer : titre inchangé ; PDF : nom de fichier suggéré
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')))
  await expect(page).toHaveTitle('CV Cyber')

  // 5. Action IA hors ligne : « En attente de connexion », rien n'est envoyé.
  await page.getByRole('button', { name: 'Importer' }).click()
  await page.getByLabel('Texte à analyser').fill('Aya Kouassi, assistante, 0708123456, anglais courant')
  await page.getByRole('button', { name: 'Analyser' }).click()
  await expect(page.getByText('En attente de connexion', { exact: false })).toBeVisible()
  expect(aiCalls).toBe(0)

  // 6. Retour du réseau : la file est vidée, le CV est complété sans rien écraser.
  await context.setOffline(false)
  await expect(page.getByText('Hors connexion', { exact: true })).toBeHidden()
  await expect.poll(() => aiCalls, { timeout: 10_000 }).toBe(1)
  await page.getByRole('button', { name: '← Éditeur' }).click()
  await expect(page.getByTestId('apercu')).toContainText('Tableur Excel') // compétence ajoutée par l'IA
  await expect(page.getByLabel('Profil', { exact: true })).toHaveValue("Assistante de gestion, trois ans d'expérience en logistique.") // saisie intacte
  info.annotations.push({ type: 'appels IA après retour du réseau', description: String(aiCalls) })
})

test('pdf.js (worker) : mis en cache à la première utilisation, puis disponible hors ligne', async ({ context, page }) => {
  const worker = readdirSync('dist/assets').find((f) => /^pdf\.worker\..+\.mjs$/.test(f))
  expect(worker).toBeTruthy()
  const url = `/assets/${worker}`
  await page.goto(`${PROD}/`)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  const inCache = () => page.evaluate(async (u) => !!(await (await caches.open('lazy-assets')).match(u)), url)
  expect(await inCache()).toBe(false) // pas précaché
  expect((await page.evaluate((u) => fetch(u).then((r) => r.status), url))).toBe(200) // première utilisation (en ligne)
  await expect.poll(inCache).toBe(true)
  await context.setOffline(true)
  expect((await page.evaluate((u) => fetch(u).then((r) => r.status), url))).toBe(200) // servi par le cache
})
