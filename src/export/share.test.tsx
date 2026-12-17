// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
afterEach(cleanup)
import { emptyCV } from '../domain/cv'
import { normalizePhone, pdfFileName, pngFileName, whatsappUrl } from './share'
import { MSG_ATS_HINT, ShareMenu } from './ShareMenu'

const cvOf = (firstName: string, lastName: string, phone = '') => {
  const cv = emptyCV('c1')
  cv.identity = { ...cv.identity, firstName, lastName, phone }
  return cv
}

describe('normalizePhone', () => {
  it('ajoute +225 par défaut, garde un indicatif explicite', () => {
    expect(normalizePhone('01 42 43 32 83')).toBe('2250142433283')
    expect(normalizePhone('+225 07 08 09 10 11')).toBe('2250708091011')
    expect(normalizePhone('+33 6 12 34 56 78')).toBe('33612345678')
    expect(normalizePhone('00225 0708091011')).toBe('2250708091011')
    expect(normalizePhone('225 0708091011')).toBe('2250708091011')
    expect(normalizePhone('  ')).toBe('')
  })
})

describe('noms de fichiers et lien WhatsApp', () => {
  it('CV_<Nom>_<Prénom>.pdf / .png', () => {
    expect(pdfFileName(cvOf('Aya', 'Kouassi'))).toBe('CV_Kouassi_Aya.pdf')
    expect(pngFileName(cvOf('Aya', 'Kouassi'))).toBe('CV_Kouassi_Aya.png')
  })
  it('wa.me avec numéro et message encodé', () => {
    expect(whatsappUrl(cvOf('Aya', 'Kouassi', '01 42 43 32 83'), 'Cyber Étoile')).toBe(
      `https://wa.me/2250142433283?text=${encodeURIComponent('Bonjour Aya, voici votre CV. — Cyber Étoile')}`,
    )
  })
  it('sans numéro : wa.me sans destinataire', () => {
    expect(whatsappUrl(cvOf('Aya', 'Kouassi'))).toBe(`https://wa.me/?text=${encodeURIComponent('Bonjour Aya, voici votre CV.')}`)
  })
})

describe('ShareMenu', () => {
  it('affiche les actions et le conseil ATS ; « Partager… » masqué sans partage de fichiers', () => {
    render(<ShareMenu cv={cvOf('Aya', 'Kouassi')} disabled={false} />)
    fireEvent.click(screen.getByRole('button', { name: /Partager/ }))
    const items = screen.getAllByRole('menuitem').map((b) => b.textContent)
    expect(items).toEqual(['Télécharger le PDF (image, pour WhatsApp)', 'Envoyer par WhatsApp', "Télécharger l'image (PNG)"])
    expect(screen.getByText(MSG_ATS_HINT)).toBeTruthy()
  })
  it('désactivé tant que le CV est l\'exemple', () => {
    render(<ShareMenu cv={cvOf('', '')} disabled />)
    expect((screen.getByRole('button', { name: /Partager/ }) as HTMLButtonElement).disabled).toBe(true)
  })
})
