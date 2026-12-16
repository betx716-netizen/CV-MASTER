// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyCV } from '../domain/cv'
import { exportPdf, pdfTitle } from './exportPdf'

const cvOf = (firstName: string, lastName: string) => {
  const cv = emptyCV('c1')
  cv.identity = { ...cv.identity, firstName, lastName }
  return cv
}

describe('pdfTitle', () => {
  it('CV_<Nom>_<Prénom>, accents conservés, espaces → _', () => {
    expect(pdfTitle(cvOf('Aya Christelle', 'Kouassi'))).toBe('CV_Kouassi_Aya_Christelle')
    expect(pdfTitle(cvOf('Élodie', "N'Guessan  Bédié"))).toBe("CV_N'Guessan_Bédié_Élodie")
  })
  it("retire les caractères interdits dans un nom de fichier et s'adapte aux noms vides", () => {
    expect(pdfTitle(cvOf('Awa', 'Diallo/Traoré: *'))).toBe('CV_DialloTraoré_Awa')
    expect(pdfTitle(cvOf('Awa', ''))).toBe('CV_Awa')
    expect(pdfTitle(cvOf('', ''))).toBe('CV')
  })
})

describe('exportPdf', () => {
  let print: ReturnType<typeof vi.spyOn>
  beforeEach(() => {
    document.title = 'Magic CV Pro'
    print = vi.spyOn(window, 'print').mockImplementation(() => {})
  })
  afterEach(() => vi.restoreAllMocks())

  it('met le titre du document pendant l’impression puis le restaure à afterprint', () => {
    let during = ''
    print.mockImplementation(() => void (during = document.title))
    exportPdf(cvOf('Aya', 'Kouassi'))
    expect(print).toHaveBeenCalledTimes(1)
    expect(during).toBe('CV_Kouassi_Aya')
    expect(document.title).toBe('CV_Kouassi_Aya') // l’impression a pu rendre la main avant la fin du dialogue
    window.dispatchEvent(new Event('afterprint'))
    expect(document.title).toBe('Magic CV Pro')
  })

  it('deux exports avant afterprint : le titre d’origine est quand même restauré', () => {
    exportPdf(cvOf('Aya', 'Kouassi'))
    exportPdf(cvOf('Awa', 'Diallo'))
    expect(document.title).toBe('CV_Diallo_Awa')
    window.dispatchEvent(new Event('afterprint'))
    expect(document.title).toBe('Magic CV Pro')
  })

  it('titre restauré aussi si l’impression échoue', () => {
    print.mockImplementation(() => {
      throw new Error('bloqué')
    })
    expect(() => exportPdf(cvOf('Aya', 'Kouassi'))).toThrow('bloqué')
    expect(document.title).toBe('Magic CV Pro')
  })
})
