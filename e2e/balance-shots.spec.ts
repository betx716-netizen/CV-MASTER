import { mkdirSync } from 'node:fs'
import { test } from '@playwright/test'

// Captures avant / après de l'équilibrage des colonnes : BALANCE_TAG=before|after (ignoré sinon).
const tag = process.env.BALANCE_TAG
const dir = process.env.BALANCE_DIR ?? '.superpowers/balance'

for (const tpl of ['modern', 'classic']) {
  for (const kase of ['medium', 'skills']) {
    test(`capture équilibrage ${tpl} ${kase}`, async ({ page }) => {
      test.skip(!tag, 'BALANCE_TAG non défini')
      mkdirSync(dir, { recursive: true })
      await page.setViewportSize({ width: 900, height: 1200 })
      await page.goto(`/e2e/harness.html?template=${tpl}&photo=1&case=${kase}`)
      await page.locator('.cv-document > .a4-page').first().waitFor()
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(400)
      await page.locator('.cv-document').screenshot({ path: `${dir}/${tpl}-${kase}-${tag}.png` })
    })
  }
}
