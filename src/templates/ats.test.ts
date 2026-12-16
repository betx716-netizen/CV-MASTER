// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { createElement } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import type { CV } from '../domain/cv'
import { CvDocument, type Measurer } from './CvDocument'
import { demoCV } from './demo'
import { SECTION_TITLES, atsReadingOrder, templates } from './index'

afterEach(cleanup)

const TITLES = Object.values(SECTION_TITLES) as string[]

function renderCv(cv: CV, measure?: Measurer) {
  const { container } = render(createElement(CvDocument, { cv, measure }))
  return container
}

const withTemplate = (templateId: string, patch: Partial<CV> = {}): CV => ({ ...demoCV, templateId, ...patch })

describe('catalogue de modèles', () => {
  it('propose au moins 8 modèles, dont au moins 3 sur une colonne compatibles ATS', () => {
    expect(templates.length).toBeGreaterThanOrEqual(8)
    const ats = templates.filter((t) => t.atsSafe)
    expect(ats.length).toBeGreaterThanOrEqual(3)
    expect(ats.every((t) => t.columns === 1)).toBe(true)
    expect(templates.map((t) => t.id)).toEqual(['modern', 'classic', 'minimalist', 'elegant', 'creative', 'executive', 'technical', 'compact'])
    expect(templates.map((t) => t.name)).toEqual(['Moderne', 'Classique', 'Minimaliste', 'Élégant', 'Créatif', 'Direction', 'Technique', 'Compact'])
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length)
  })
})

describe.each(templates.map((t) => [t.id, t] as const))('modèle %s', (id, meta) => {
  it('rend des pages A4 avec uniquement des titres standards', () => {
    const root = renderCv(withTemplate(id))
    expect(root.querySelectorAll('.a4-page:not([data-measure] .a4-page)').length).toBeGreaterThan(0)
    const titles = [...root.querySelectorAll('.cv-section-title')].map((el) => el.textContent)
    expect(titles.length).toBeGreaterThan(0)
    for (const t of titles) expect(TITLES).toContain(t)
  })

  it('garde le nom et le premier poste en texte', () => {
    const root = renderCv(withTemplate(id))
    const text = root.querySelector('.cv-document > .a4-page')!.textContent!
    expect(text).toContain('KOUASSI')
    expect(text).toContain('Assistante transit')
  })

  it('affiche les outils informatiques, les qualités et le site web comme Magic CV', () => {
    const root = renderCv(withTemplate(id))
    const text = [...root.querySelectorAll('.cv-document > .a4-page')].map((p) => p.textContent).join(' ')
    expect(text).toContain('SYDAM World')
    expect(text).toContain('Rigueur')
    expect(text).toContain('aya-kouassi.ci')
    const titles = [...root.querySelectorAll('.cv-section-title')].map((el) => el.textContent)
    expect(titles).toContain('Outils informatiques')
    expect(titles).toContain('Qualités')
  })

  it('pied de page numéroté sur chaque page', () => {
    const root = renderCv(withTemplate(id))
    const pages = [...root.querySelectorAll('.cv-document > .a4-page')]
    pages.forEach((p, i) => expect(p.querySelector('.cv-foot-page')!.textContent).toBe(`Page ${i + 1} / ${pages.length}`))
  })

  if (meta.atsSafe) {
    it("se lit dans l'ordre identité, profil, expérience, formation, compétences", () => {
      const root = renderCv(withTemplate(id))
      expect(atsReadingOrder(root).slice(0, 5)).toEqual(['identite', 'profil', 'experience', 'formation', 'competences'])
    })
  }

  if (meta.hasPhoto) {
    it('sans photo, n’affiche aucun emplacement de photo', () => {
      const root = renderCv(withTemplate(id, { identity: { ...demoCV.identity, photo: null } }))
      expect(root.querySelector('img, .cv-photo')).toBeNull()
    })
    it('avec photo, affiche la photo', () => {
      const photo = 'data:image/png;base64,iVBORw0KGgo='
      const root = renderCv(withTemplate(id, { identity: { ...demoCV.identity, photo } }))
      expect(root.querySelector('.cv-document > .a4-page img.cv-photo')).not.toBeNull()
    })
  }
})

describe('CvDocument', () => {
  it('retire les emojis collés depuis WhatsApp', () => {
    const cv = withTemplate('minimalist', { profile: 'Motivée \u{1F4AA}\u{1F3FE} et sérieuse \u{1F64F}' })
    const root = renderCv(cv)
    expect(root.querySelector('[data-block-id="profil"]')!.textContent).toBe('Motivée et sérieuse')
  })

  it('omet les rubriques vides', () => {
    const root = renderCv(withTemplate('minimalist', { interests: [], languages: [] }))
    const titles = [...root.querySelectorAll('.cv-section-title')].map((el) => el.textContent)
    expect(titles).not.toContain('Langues')
    expect(titles).not.toContain("Centres d'intérêt")
  })

  it('pagine selon les hauteurs mesurées, titre jamais séparé de son premier élément', () => {
    const measure: Measurer = { blockHeight: () => 100, pageHeight: () => 401 }
    const root = renderCv(withTemplate('minimalist'), measure)
    const pages = [...root.querySelectorAll('.cv-document > .a4-page')]
    expect(pages.length).toBeGreaterThan(1)
    for (const page of pages) {
      const blocks = [...page.querySelectorAll('.page-main [data-block-id]')]
      expect(blocks.length).toBeGreaterThan(0)
      expect(blocks.length).toBeLessThanOrEqual(4)
      expect(blocks.at(-1)!.getAttribute('data-kind')).not.toBe('title')
    }
  })

  it('fitOnePage réduit sur une seule page quand la réduction suffit', () => {
    const cv = withTemplate('minimalist')
    const count = renderCv(cv).querySelectorAll('.cv-document > .a4-page [data-block-id]').length
    cleanup()
    const measure: Measurer = { blockHeight: () => 10, pageHeight: () => count * 10 * 0.9 + 1 }
    const { container } = render(createElement(CvDocument, { cv, measure, fitOnePage: true }))
    const pages = container.querySelectorAll('.cv-document > .a4-page')
    expect(pages.length).toBe(1)
    const inner = pages[0].querySelector<HTMLElement>('.page-main-inner')!
    expect(inner.style.transform).toMatch(/^scale\(0\.9/)
  })

  it('un modèle inconnu retombe sur le modèle par défaut (Exécutif), un ancien id sur son équivalent Magic CV', () => {
    const root = renderCv(withTemplate('inexistant'))
    expect(root.querySelector('.cv-document > .a4-page')!.classList.contains('tpl-executive')).toBe(true)
    cleanup()
    const old = renderCv(withTemplate('sobre'))
    expect(old.querySelector('.cv-document > .a4-page')!.classList.contains('tpl-minimalist')).toBe(true)
  })

  it('continue la colonne latérale sur les pages suivantes au lieu de la couper', () => {
    const skills = Array.from({ length: 40 }, (_, i) => `Loisir ${i + 1}`)
    const measure: Measurer = { blockHeight: () => 100, pageHeight: () => 501 }
    const root = renderCv(withTemplate('modern', { interests: skills }), measure)
    const pages = [...root.querySelectorAll('.cv-document > .a4-page')]
    const sideTexts = pages.map((p) => p.querySelector('.page-side')!.textContent!)
    expect(pages.length).toBeGreaterThan(1)
    const all = sideTexts.join(' ')
    for (const s of skills) expect(all).toContain(s)
    for (const p of pages) {
      expect(p.querySelectorAll('.page-side [data-block-id]').length).toBeLessThanOrEqual(5)
      const sideBlocks = [...p.querySelectorAll('.page-side [data-block-id]')]
      if (sideBlocks.length) expect(sideBlocks.at(-1)!.getAttribute('data-kind')).not.toBe('title')
    }
  })

  it("répartit une expérience plus haute qu'une page sur plusieurs pages, sans perdre de puce", () => {
    const bullets = Array.from({ length: 20 }, (_, i) => `Tâche numéro ${i + 1}`)
    const cv = withTemplate('minimalist', { experiences: [{ ...demoCV.experiences[0], bullets }] })
    const measure: Measurer = { blockHeight: () => 100, pageHeight: () => 801 }
    const root = renderCv(cv, measure)
    const pages = [...root.querySelectorAll('.cv-document > .a4-page')]
    expect(pages.length).toBeGreaterThan(2)
    const text = pages.map((p) => p.textContent).join(' ')
    for (const b of bullets) expect(text).toContain(b)
    for (const p of pages) expect(p.querySelectorAll('[data-block-id]').length).toBeLessThanOrEqual(8)
  })
})

describe('format du papier et champs Magic CV', () => {
  it('A4 par défaut, A3 via la classe paper-a3 ; taille du texte en variable CSS', () => {
    const a4 = renderCv(demoCV)
    const page = a4.querySelector('.cv-document > .a4-page') as HTMLElement
    expect(page.classList.contains('paper-a4')).toBe(true)
    expect(page.dataset.paper).toBe('A4')
    cleanup()
    const a3 = renderCv({ ...demoCV, paperSize: 'A3', fontScale: 1.1 })
    const page3 = a3.querySelector('.cv-document > .a4-page') as HTMLElement
    expect(page3.classList.contains('paper-a3')).toBe(true)
    expect(page3.style.getPropertyValue('--font-scale')).toBe('1.1')
  })

  it('le CV nettoyé garde les nouveaux champs sans casser le rendu', () => {
    const c = renderCv({ ...demoCV, itTools: ['Excel'], softSkills: ['Sérieux'], identity: { ...demoCV.identity, website: 'a.ci' } })
    expect(c.querySelector('.cv-document > .a4-page')).not.toBeNull()
  })
})
