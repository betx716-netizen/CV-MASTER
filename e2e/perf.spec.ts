import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { expect, test } from '@playwright/test'
import { PROD, seedAccount } from './prod'

const MAX_INITIAL_JS_GZIP = 250 * 1000 // 250 Ko
const MAX_INTERACTIVE_MS = 2000
const CPU_SLOWDOWN = 4

test("bundle initial ≤ 250 Ko gzip (JS référencé par index.html), sans pdf.js ni mammoth", () => {
  const html = readFileSync('dist/index.html', 'utf8')
  const refs = [...html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="(\/assets\/[^"]+\.js)"/g)].map((m) => m[1])
  expect(refs.length).toBeGreaterThan(0)
  const sizes = refs.map((r) => ({ file: r, gzip: gzipSync(readFileSync(`dist${r}`)).length }))
  const total = sizes.reduce((n, s) => n + s.gzip, 0)
  test.info().annotations.push({ type: 'JS initial gzip', description: `${(total / 1000).toFixed(1)} Ko (${sizes.map((s) => s.file).join(', ')})` })
  expect(total, `JS initial : ${JSON.stringify(sizes)}`).toBeLessThanOrEqual(MAX_INITIAL_JS_GZIP)
  // Les bibliothèques lourdes ne font jamais partie du chargement initial.
  expect(refs.filter((r) => /chunk-(pdf|lib)|pdf\.worker/.test(r))).toEqual([])
})

test.describe('temps avant interactivité, CPU ralenti ×4', () => {
  // Pire cas : pas de service worker ni de cache HTTP, tout est relu et réévalué.
  test.use({ serviceWorkers: 'block' })

  test(`l'appli est utilisable en moins de ${MAX_INTERACTIVE_MS / 1000} s`, async ({ page }) => {
    await page.goto(`${PROD}/`)
    await seedAccount(page)

    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN })

    const times: number[] = []
    for (let i = 0; i < 3; i++) {
      await page.goto('about:blank')
      await page.goto(`${PROD}/`)
      // « Interactif » : la recherche est affichée ET répond à la saisie.
      const search = page.getByLabel('Rechercher un client')
      await search.fill('a')
      await expect(search).toHaveValue('a')
      times.push(await page.evaluate(() => performance.now())) // depuis le début de la navigation
    }
    times.sort((a, b) => a - b)
    const median = times[1]
    test.info().annotations.push({ type: `interactif (CPU ×${CPU_SLOWDOWN}, sans cache)`, description: `${times.map((t) => Math.round(t)).join(' / ')} ms, médiane ${Math.round(median)} ms` })
    expect(median).toBeLessThan(MAX_INTERACTIVE_MS)
  })
})
