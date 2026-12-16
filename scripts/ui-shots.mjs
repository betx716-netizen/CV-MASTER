// Captures d'écran de l'interface (1366×768) avec données de démonstration et faux serveur Supabase.
// Usage : node scripts/ui-shots.mjs  → .superpowers/ui/<écran>.png
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const PORT = 4177
const BASE = `http://localhost:${PORT}`
const OUT = '.superpowers/ui'
mkdirSync(OUT, { recursive: true })

const server = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], {
  env: { ...process.env, VITE_SUPABASE_URL: 'https://sb.test', VITE_SUPABASE_ANON_KEY: 'demo' },
  stdio: 'ignore',
  detached: true,
})
const today = new Date().toISOString().slice(0, 10)

try {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(BASE)).ok) break } catch { /* démarrage */ }
    await new Promise((r) => setTimeout(r, 500))
  }
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true })
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } })
  // Faux Supabase : date serveur, cyber, abonnement, rôle admin et liste des cybers.
  await context.route('https://sb.test/**', async (route) => {
    const url = route.request().url()
    const json = (body) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) })
    if (url.includes('/rpc/server_today')) return json(today)
    if (url.includes('/rpc/is_admin')) return json(true)
    if (url.includes('/rpc/admin_list_cybers')) return json([
      { id: 'c1', name: 'Cyber Le Plateau', owner_email: 'plateau@cyber.ci', paid_until: '2027-01-14', daily_ai_limit: 30, used_today: 12 },
      { id: 'c2', name: 'Yop Connect', owner_email: 'yopconnect@gmail.com', paid_until: '2027-01-02', daily_ai_limit: 50, used_today: 41 },
      { id: 'c3', name: 'Cocody Services', owner_email: 'cocody.services@gmail.com', paid_until: '2026-12-01', daily_ai_limit: 30, used_today: 0 },
      { id: 'c4', name: 'Treichville Net', owner_email: null, paid_until: null, daily_ai_limit: 30, used_today: 0 },
    ])
    if (url.includes('/rest/v1/cybers')) return json([{ id: 'c1', name: 'Cyber Le Plateau', daily_ai_limit: 30 }])
    if (url.includes('/rest/v1/subscriptions')) return json([{ paid_until: '2027-01-14' }])
    return json({})
  })
  const page = await context.newPage()
  await page.goto(BASE)
  await page.getByRole('button', { name: 'Se connecter' }).waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: `${OUT}/login.png` })

  // Compte, session, compteur IA et 4 clients de démonstration.
  await page.evaluate(async (serverDate) => {
    localStorage.setItem('sb-sb-auth-token', JSON.stringify({
      access_token: 'demo', refresh_token: 'demo', token_type: 'bearer', expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 86400 * 365, user: { id: 'u1', email: 'plateau@cyber.ci', aud: 'authenticated' },
    }))
    const { db } = await import('/src/store/db.ts')
    const { demoCV } = await import('/src/templates/demo.ts')
    await db.meta.put({ key: 'account', value: { userId: 'u1', email: 'plateau@cyber.ci' } })
    await db.meta.put({ key: 'subscription', value: { paidUntil: '2027-01-14', lastServerDate: serverDate, cyberName: 'Cyber Le Plateau', dailyLimit: 30 } })
    await db.meta.put({ key: 'aiUsage', value: { used: 12, limit: 30, serverDate } })
    const people = [
      ['Aya Kouassi', '07 08 12 34 56', 'modern', 0],
      ['Koffi Yao', '05 44 21 09 87', 'classic', 2],
      ['Mariam Traoré', '01 02 33 44 55', 'elegant', 5],
      ['Serge Bamba', '07 77 65 43 21', 'technical', 12],
    ]
    for (const [name, phone, templateId, daysAgo] of people) {
      const id = crypto.randomUUID()
      const at = new Date(Date.now() - daysAgo * 86400000).toISOString()
      await db.clients.add({ id, fullName: name, phone, createdAt: at, updatedAt: at })
      const [firstName, lastName] = name.split(' ')
      await db.cvs.add({ ...demoCV, id: crypto.randomUUID(), clientId: id, version: 1, parentId: null, label: 'Version 1', templateId,
        identity: { ...demoCV.identity, firstName, lastName, phone }, createdAt: at, updatedAt: at })
    }
  }, today)
  await page.reload()
  await page.getByRole('heading', { name: 'Clients' }).waitFor()
  await page.getByText('Aya Kouassi').waitFor()
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${OUT}/dashboard.png` })

  await page.getByText('Aya Kouassi').click()
  await page.getByTestId('apercu').locator('.cv-document > .a4-page').first().waitFor()
  await page.waitForTimeout(800)
  await page.screenshot({ path: `${OUT}/editor.png` })
  await page.getByRole('radiogroup', { name: 'Modèle' }).scrollIntoViewIfNeeded()
  await page.waitForTimeout(800)
  await page.screenshot({ path: `${OUT}/modeles.png` })
  const scroll = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  console.log('editor horizontal scroll:', scroll)

  // Éditeur avec un CV vide : l'aperçu montre l'exemple.
  await page.goto(`${BASE}/#/`)
  await page.reload()
  await page.getByRole('button', { name: /Nouveau client/ }).click()
  await page.getByPlaceholder('Ex. Awa Koné').fill('Nouveau client')
  await page.keyboard.press('Enter')
  await page.getByLabel('Prénom').fill('') // le nouveau client reprend son nom : on le vide pour obtenir un CV vide
  await page.getByLabel('Nom', { exact: true }).fill('')
  await page.getByTestId('exemple').waitFor()
  await page.waitForTimeout(800)
  await page.screenshot({ path: `${OUT}/editor-vide.png` })
  await page.goto(BASE)
  await page.getByText('Aya Kouassi').click()
  await page.getByTestId('apercu').locator('.cv-document > .a4-page').first().waitFor()

  await page.getByRole('button', { name: 'Importer' }).click()
  await page.getByRole('tablist').waitFor()
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${OUT}/import.png` })

  await page.goto(`${BASE}/#/admin`)
  await page.getByText('Cyber Le Plateau').waitFor()
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${OUT}/admin.png` })

  for (const [w, h] of [[1280, 720], [1366, 768]]) {
    await page.setViewportSize({ width: w, height: h })
    for (const hash of ['', '#/admin']) {
      await page.goto(`${BASE}/${hash}`)
      await page.waitForTimeout(800)
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      console.log(`${w}x${h} ${hash || 'dashboard'} overflow:`, over)
    }
  }
  await browser.close()
} finally {
  try { process.kill(-server.pid) } catch { server.kill() }
}
