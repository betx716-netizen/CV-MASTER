import { describe, expect, it } from 'vitest'
import { cvSchema, emptyCV, normalizeCV } from './cv'

describe('emptyCV', () => {
  it('produit un CV valide pour le client donné', () => {
    const cv = emptyCV('c1')
    expect(cv.clientId).toBe('c1')
    expect(cv.version).toBe(1)
    expect(cv.parentId).toBeNull()
    expect(cv.identity.photo).toBeNull()
    expect(cvSchema.safeParse(cv).success).toBe(true)
  })

  it('génère un id différent à chaque appel', () => {
    expect(emptyCV('c1').id).not.toBe(emptyCV('c1').id)
  })
})

describe('cvSchema', () => {
  it('rejette un CV sans identity.lastName', () => {
    const cv = emptyCV('c1')
    const { lastName: _omit, ...identity } = cv.identity
    expect(cvSchema.safeParse({ ...cv, identity }).success).toBe(false)
  })

  it('accepte une expérience en cours (end null) et une photo', () => {
    const cv = emptyCV('c1')
    cv.identity.photo = 'data:image/jpeg;base64,AAAA'
    cv.experiences.push({
      id: 'e1', role: 'Vendeur', company: 'Ets Kone', city: 'Abidjan',
      start: '2022-01', end: null, bullets: ["Accueil de l'équipe"],
    })
    expect(cvSchema.safeParse(cv).success).toBe(true)
  })
})

describe('nouveaux champs Magic CV', () => {
  it('emptyCV : valeurs par défaut', () => {
    const cv = emptyCV('c1')
    expect(cv.identity.website).toBe('')
    expect(cv.itTools).toEqual([])
    expect(cv.softSkills).toEqual([])
    expect(cv.paperSize).toBe('A4')
    expect(cv.fontScale).toBe(1)
  })

  it('un ancien CV (sans les nouveaux champs) est encore valide et reçoit les défauts', () => {
    const { itTools: _a, softSkills: _b, paperSize: _c, fontScale: _d, ...old } = emptyCV('c1')
    const { website: _w, ...identity } = old.identity
    const parsed = cvSchema.parse({ ...old, identity })
    expect(parsed.identity.website).toBe('')
    expect(parsed.paperSize).toBe('A4')
    expect(parsed.fontScale).toBe(1)
    expect(parsed.itTools).toEqual([])
  })

  it('rejette un format de papier inconnu et une taille de texte hors limites', () => {
    const cv = emptyCV('c1')
    expect(cvSchema.safeParse({ ...cv, paperSize: 'A5' }).success).toBe(false)
    expect(cvSchema.safeParse({ ...cv, fontScale: 0.5 }).success).toBe(false)
    expect(cvSchema.safeParse({ ...cv, fontScale: 1.3 }).success).toBe(false)
    expect(cvSchema.safeParse({ ...cv, fontScale: 0.85, paperSize: 'A3' }).success).toBe(true)
  })

  it('normalizeCV complète un ancien objet et borne la taille du texte', () => {
    const { itTools: _a, softSkills: _b, paperSize: _c, fontScale: _d, ...old } = emptyCV('c1')
    const { website: _w, ...identity } = old.identity
    const n = normalizeCV({ ...old, identity } as never)
    expect(n.identity.website).toBe('')
    expect(n.itTools).toEqual([])
    expect(n.softSkills).toEqual([])
    expect(n.paperSize).toBe('A4')
    expect(n.fontScale).toBe(1)
    expect(normalizeCV({ ...emptyCV('c1'), fontScale: 3 }).fontScale).toBe(1.15)
    expect(normalizeCV({ ...emptyCV('c1'), paperSize: 'Z' as never }).paperSize).toBe('A4')
    expect(cvSchema.safeParse(n).success).toBe(true)
  })

  it('normalizeCV convertit les anciens modèles vers les modèles Magic CV', () => {
    const cases: Record<string, string> = {
      classique: 'minimalist', sobre: 'minimalist', net: 'executive', moderne: 'modern',
      bicolonne: 'elegant', 'photo-gauche': 'classic', elegant: 'elegant', compact: 'compact',
    }
    for (const [old, now] of Object.entries(cases)) expect(normalizeCV({ ...emptyCV('c1'), templateId: old }).templateId).toBe(now)
    expect(normalizeCV({ ...emptyCV('c1'), templateId: 'technical' }).templateId).toBe('technical')
    expect(normalizeCV({ ...emptyCV('c1'), templateId: 'inconnu' }).templateId).toBe('executive')
    expect(emptyCV('c1').templateId).toBe('executive')
  })
})
