import { expect, test } from '@playwright/test'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { readFile } from 'node:fs/promises'

for (const paper of ['A4', 'A3'] as const) {
  test(`Télécharger le PDF (${paper}) : un fichier, une page par page affichée`, async ({ page }) => {
    await page.goto(`/e2e/harness.html?template=classic&long=1&share=1&paper=${paper}`)
    await page.locator('.cv-document > .a4-page').first().waitFor()
    const n = await page.locator('.cv-document > .a4-page').count()
    await page.getByRole('button', { name: /Partager/ }).click()
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', { name: /Télécharger le PDF/ }).click()])
    expect(dl.suggestedFilename()).toBe('CV_Kouassi_Aya_Christelle.pdf')
    const doc = await getDocument({ data: new Uint8Array(await readFile(await dl.path())) }).promise
    expect(doc.numPages).toBe(n)
    expect(n).toBeGreaterThan(1)
    const [w, h] = paper === 'A4' ? [595.28, 841.89] : [841.89, 1190.55]
    for (let i = 1; i <= n; i++) {
      const vp = (await doc.getPage(i)).getViewport({ scale: 1 })
      expect(vp.width).toBeCloseTo(w, 0)
      expect(vp.height).toBeCloseTo(h, 0)
    }
  })
}
