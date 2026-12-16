import { expect, test, type Page } from '@playwright/test'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { templates } from '../src/templates/index'

async function pdfPagesText(page: Page): Promise<string[]> {
  await page.emulateMedia({ media: 'print' })
  const pdf = await page.pdf({ format: 'A4', printBackground: true })
  const doc = await getDocument({ data: new Uint8Array(pdf), useSystemFonts: true }).promise
  const pages: string[] = []
  for (let i = 1; i <= doc.numPages; i++) {
    const content = await (await doc.getPage(i)).getTextContent()
    pages.push(content.items.map((it) => ('str' in it ? it.str : '')).join(' '))
  }
  return pages
}

async function open(page: Page, query: string) {
  await page.goto(`/e2e/harness.html?${query}`)
  await page.locator('.cv-document > .a4-page').first().waitFor()
  await page.evaluate(() => document.fonts.ready)
}

for (const t of templates) {
  test(`PDF texte du modèle ${t.id}`, async ({ page }) => {
    await open(page, `template=${t.id}`)
    const screenPages = await page.locator('.cv-document > .a4-page').count()
    const text = await pdfPagesText(page)
    const all = text.join(' ').replace(/\s+/g, ' ')
    expect(all).toContain('Aya Christelle')
    expect(all).toContain('KOUASSI')
    expect(all).toContain('Assistante transit')
    // Les titres de rubriques restent des mots entiers (pas de lettres espacées).
    expect(all.toLowerCase()).toContain('expérience professionnelle')
    expect(all.toLowerCase()).toContain('compétences')
    // Une page à l'écran = une page dans le PDF, aucune page vide.
    expect(text.length).toBe(screenPages)
    for (const p of text) expect(p.trim().length).toBeGreaterThan(0)
  })
}

test('CV très long : plusieurs pages, aucune rubrique coupée de son premier élément', async ({ page }) => {
  await open(page, 'template=classique&long=1')
  const pages = page.locator('.cv-document > .a4-page')
  expect(await pages.count()).toBeGreaterThanOrEqual(3)
  const lastKinds = await pages.evaluateAll((els) =>
    els.map((el) => [...el.querySelectorAll('.page-main [data-block-id]')].at(-1)?.getAttribute('data-kind')),
  )
  for (const kind of lastKinds) expect(kind).not.toBe('title')
  // Aucun bloc ne déborde de la zone utile de sa page.
  const overflow = await pages.evaluateAll((els) =>
    els.some((el) => {
      const main = el.querySelector('.page-main')!
      const limit = main.getBoundingClientRect().bottom - parseFloat(getComputedStyle(main).paddingBottom)
      return [...main.querySelectorAll('[data-block-id]')].some((b) => b.getBoundingClientRect().bottom > limit + 0.5)
    }),
  )
  expect(overflow).toBe(false)
  const text = await pdfPagesText(page)
  expect(text.length).toBe(await pages.count())
})
