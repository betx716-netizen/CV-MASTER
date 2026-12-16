// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyCV } from '../domain/cv'
import { db } from '../store/db'
import { saveCV, getCV } from '../store/cvs'
import { templates } from '../templates'
import { demoCV } from '../templates/demo'
import { Editor } from './Editor'
import { exampleFor, showsExample } from './example'
import { TemplatePicker } from './sections/TemplatePicker'
import * as pdf from '../export/exportPdf'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})
beforeEach(async () => {
  await db.cvs.clear()
})

describe('showsExample', () => {
  it('vrai sans profil, expérience, formation ni compétence, même avec une identité', () => {
    const c = emptyCV('c')
    expect(showsExample(c)).toBe(true)
    expect(showsExample({ ...c, identity: { ...c.identity, firstName: 'Awa', lastName: 'Koné' } })).toBe(true)
  })
  it('faux dès un profil, une expérience, une formation ou une compétence', () => {
    const c = emptyCV('c')
    expect(showsExample({ ...c, profile: 'x' })).toBe(false)
    expect(showsExample({ ...c, experiences: demoCV.experiences.slice(0, 1) })).toBe(false)
    expect(showsExample({ ...c, education: demoCV.education.slice(0, 1) })).toBe(false)
    expect(showsExample({ ...c, skills: ['Excel'] })).toBe(false)
  })
  it("l'exemple garde le modèle et reprend l'identité remplie du client", () => {
    const c = emptyCV('c')
    const ex = exampleFor({ ...c, templateId: 'technical', identity: { ...c.identity, firstName: 'Awa', lastName: 'Koné' } })
    expect(ex.templateId).toBe('technical')
    expect(ex.identity.firstName).toBe('Awa')
    expect(ex.identity.title).toBe(demoCV.identity.title)
    expect(ex.profile).toBe(demoCV.profile)
  })
})

describe('Editor avec CV vide', () => {
  async function open() {
    const cv = emptyCV('c1')
    await saveCV(cv)
    render(<Editor cvId={cv.id} />)
    await screen.findByLabelText('Prénom')
    return cv
  }
  const pageText = () => document.querySelector('[data-testid="apercu"] .a4-page:not([data-measure] .a4-page)')?.textContent ?? ''

  it("montre l'exemple avec son étiquette, impression désactivée, puis le vrai CV dès la frappe", async () => {
    const spy = vi.spyOn(pdf, 'exportPdf').mockImplementation(() => {})
    await open()
    await waitFor(() => expect(pageText()).toMatch(/Kouassi/i))
    expect(screen.getByText('Exemple — remplissez le formulaire')).toBeTruthy()
    const print = screen.getByRole('button', { name: /imprimer/i }) as HTMLButtonElement
    expect(print.disabled).toBe(true)
    expect(print.title).toBe("Remplissez le CV avant d'imprimer")
    fireEvent.click(print)
    fireEvent.keyDown(window, { key: 'p', ctrlKey: true })
    expect(spy).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText('Prénom'), { target: { value: 'Awa' } })
    await waitFor(() => expect(pageText()).toContain('Awa')) // identité réelle sur l'exemple
    expect(pageText()).toMatch(/Kouassi/i)
    expect(screen.getByText('Exemple — remplissez le formulaire')).toBeTruthy()
    expect((screen.getByRole('button', { name: /imprimer/i }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(screen.getByLabelText(/^Profil/i), { target: { value: 'Rigoureuse.' } })
    await waitFor(() => expect(pageText()).not.toMatch(/Kouassi/i))
    expect(screen.queryByText('Exemple — remplissez le formulaire')).toBeNull()
    expect((screen.getByRole('button', { name: /imprimer/i }) as HTMLButtonElement).disabled).toBe(false)
  })

  it("n'enregistre jamais les données de démonstration", async () => {
    const cv = await open()
    await waitFor(() => expect(pageText()).toMatch(/Kouassi/i))
    await new Promise((r) => setTimeout(r, 700))
    const saved = await getCV(cv.id)
    expect(saved?.identity.lastName).toBe('')
    expect(saved?.experiences).toHaveLength(0)
  })
})

describe('TemplatePicker', () => {
  it('chaque vignette est le vrai modèle rempli avec le CV de démonstration', () => {
    render(<TemplatePicker value="modern" onChange={() => {}} fitOnePage={false} onFitOnePage={() => {}} />)
    for (const t of templates) {
      const thumb = screen.getByTestId(`vignette-${t.id}`)
      expect(thumb.querySelector(`.tpl-${t.id}`)).not.toBeNull()
      expect(within(thumb).getAllByText(/Kouassi/i).length).toBeGreaterThan(0)
    }
    expect(screen.getAllByText('Compatible ATS').length).toBeGreaterThan(0)
    expect(screen.getByRole('radio', { checked: true }).textContent).toContain(templates[0].name)
  })
})
