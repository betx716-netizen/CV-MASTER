import { expect, test } from '@playwright/test'
import { templates } from '../src/templates/index'

// Équilibrage des colonnes : sur la dernière page, les deux colonnes ont des hauteurs proches,
// sauf si la plus longue ne contient plus aucune rubrique déplaçable.
const cases: Record<string, string> = { short: 'case=short', medium: 'case=medium', skills: 'case=skills', long: 'long=1&huge=1' }

for (const t of templates.filter((x) => x.columns === 2)) {
  for (const [name, query] of Object.entries(cases)) {
    test(`colonnes équilibrées (${t.id}, ${name})`, async ({ page }) => {
      await page.goto(`/e2e/harness.html?template=${t.id}&photo=1&${query}`)
      await page.locator('.cv-document > .a4-page').first().waitFor()
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(300)
      const r = await page.locator('.cv-document > .a4-page').last().evaluate((pg) => {
        const col = (sel: string) => {
          const c = pg.querySelector<HTMLElement>(sel)!
          const blocks = [...c.querySelectorAll<HTMLElement>('[data-block-id]')]
          const top = c.getBoundingClientRect().top + parseFloat(getComputedStyle(c).paddingTop)
          const used = blocks.length ? blocks.at(-1)!.getBoundingClientRect().bottom - top : 0
          return { used, movable: blocks.some((b) => b.dataset.movable === 'true') }
        }
        const main = col('.page-main')
        const side = col('.page-side')
        return { main, side, pageH: pg.getBoundingClientRect().height, pages: document.querySelectorAll('.cv-document > .a4-page').length }
      })
      const longer = r.main.used >= r.side.used ? r.main : r.side
      const diff = Math.abs(r.main.used - r.side.used)
      expect(diff < 0.35 * r.pageH || !longer.movable, JSON.stringify(r)).toBe(true)
    })
  }
}

// Répartition des pages : un CV de 2 pages a ses deux pages remplies à peu près autant (colonne principale).
for (const t of templates) {
  for (const [name, query] of Object.entries(cases)) {
    test(`pages équilibrées (${t.id}, ${name})`, async ({ page }) => {
      await page.goto(`/e2e/harness.html?template=${t.id}&photo=1&${query}`)
      await page.locator('.cv-document > .a4-page').first().waitFor()
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(300)
      const fills = await page.locator('.cv-document > .a4-page').evaluateAll((pgs) =>
        pgs.map((pg) => {
          const c = pg.querySelector<HTMLElement>('.page-main')!
          const blocks = [...c.querySelectorAll<HTMLElement>('[data-block-id]')]
          const top = blocks.length ? blocks[0].getBoundingClientRect().top : 0
          const used = blocks.length ? blocks.at(-1)!.getBoundingClientRect().bottom - top : 0
          return used / pg.getBoundingClientRect().height
        }),
      )
      test.skip(fills.length !== 2, `${fills.length} page(s)`)
      expect(Math.abs(fills[0] - fills[1]), JSON.stringify(fills)).toBeLessThan(0.25)
    })
  }
}
