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
    // Les modèles Magic CV mettent noms et titres en capitales (CSS) : on compare sans tenir compte de la casse,
    // mais les mots doivent rester entiers (pas de lettres espacées).
    const all = text.join(' ').replace(/\s+/g, ' ').toLocaleLowerCase('fr-FR')
    expect(all).toContain('aya christelle')
    expect(all).toContain('kouassi')
    expect(all).toContain('assistante transit')
    expect(all).toContain('expérience professionnelle')
    expect(all).toContain('compétences')
    expect(all).toContain('outils informatiques')
    expect(all).toContain('qualités')
    expect(all).toContain('sydam world')
    // Une page à l'écran = une page dans le PDF, aucune page vide.
    expect(text.length).toBe(screenPages)
    for (const p of text) expect(p.trim().length).toBeGreaterThan(0)
  })
}

/** Vrai si un bloc dépasse la zone utile de sa colonne (principale ou latérale). */
async function anyOverflow(page: Page): Promise<boolean> {
  return page.locator('.cv-document > .a4-page').evaluateAll((els) =>
    els.some((el) =>
      [...el.querySelectorAll<HTMLElement>('.page-main, .page-side')].some((col) => {
        const limit = col.getBoundingClientRect().bottom - parseFloat(getComputedStyle(col).paddingBottom)
        return [...col.querySelectorAll('[data-block-id]')].some((b) => b.getBoundingClientRect().bottom > limit + 0.5)
      }),
    ),
  )
}

for (const t of templates) {
  test(`CV très long (${t.id}) : rien ne déborde, tout le texte est dans le PDF`, async ({ page }) => {
    await open(page, `template=${t.id}&long=1&huge=1&photo=1`)
    const pages = page.locator('.cv-document > .a4-page')
    expect(await pages.count()).toBeGreaterThanOrEqual(2)
    const lastKinds = await pages.evaluateAll((els) =>
      els.flatMap((el) =>
        [...el.querySelectorAll('.page-main, .page-side')].map((col) =>
          [...col.querySelectorAll('[data-block-id]')].at(-1)?.getAttribute('data-kind'),
        ),
      ),
    )
    for (const kind of lastKinds) expect(kind).not.toBe('title')
    expect(await anyOverflow(page)).toBe(false)
    const text = await pdfPagesText(page)
    expect(text.length).toBe(await pages.count())
    const all = text.join(' ').replace(/\s+/g, ' ').toLocaleLowerCase('fr-FR')
    for (const n of [1, 23, 45]) expect(all).toContain(`compétence métier ${n}`)
    expect(all).toContain('langue 8')
    expect(all).toContain('loisir 12')
    expect(all).toContain('logiciel 14')
    expect(all).toContain('qualité 10')
  })
}

test('une expérience plus haute qu\'une page continue sur la page suivante sans rien perdre', async ({ page }) => {
  await open(page, 'template=modern&bigexp=1')
  expect(await page.locator('.cv-document > .a4-page').count()).toBeGreaterThanOrEqual(2)
  expect(await anyOverflow(page)).toBe(false)
  const all = (await pdfPagesText(page)).join(' ').replace(/\s+/g, ' ')
  for (let n = 1; n <= 70; n++) expect(all).toContain(`Mission détaillée numéro ${n} `.trim())
})

for (const t of templates) test(`papier A3 (${t.id}) : la page imprimée fait 297 x 420 mm`, async ({ page }) => {
  await open(page, `template=${t.id}&paper=A3`)
  await page.emulateMedia({ media: 'print' })
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true })
  const doc = await getDocument({ data: new Uint8Array(pdf), useSystemFonts: true }).promise
  const [x0, y0, x1, y1] = (await doc.getPage(1)).view
  expect(Math.round(((x1 - x0) / 72) * 25.4)).toBe(297)
  expect(Math.round(((y1 - y0) / 72) * 25.4)).toBe(420)
})
