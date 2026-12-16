import { mkdirSync } from 'node:fs'
import { test } from '@playwright/test'
import { templates } from '../src/templates/index'

// Captures pour la relecture visuelle : .superpowers/shots/<id>.png (ignoré par git).
const dir = '.superpowers/shots'

for (const t of templates) {
  test(`capture du modèle ${t.id}`, async ({ page }) => {
    mkdirSync(dir, { recursive: true })
    await page.setViewportSize({ width: 900, height: 1200 })
    await page.goto(`/e2e/harness.html?template=${t.id}&photo=1`)
    await page.locator('.cv-document > .a4-page').first().waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.locator('.cv-document > .a4-page').first().screenshot({ path: `${dir}/${t.id}.png` })
    const n = await page.locator('.cv-document > .a4-page').count()
    if (n > 1) await page.locator('.cv-document > .a4-page').nth(1).screenshot({ path: `${dir}/${t.id}-p2.png` })
  })
}
