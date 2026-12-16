import { describe, expect, it } from 'vitest'
import { inSource, normalize, validateOutput } from './validate'
import { buildGeminiBody, geminiText, offerText, sourceText } from './prompts'

const source = `Kouassi Awa, caissière chez Prosuma (Abidjan) de 2019 à 2022.
BTS Gestion Commerciale, IUPA, 2018. Compétences : Excel, accueil client.`

const good = {
  identity: { firstName: 'Awa', lastName: 'Kouassi', title: 'Caissière', phone: '', email: '', city: 'Abidjan' },
  profile: '',
  experiences: [{ role: 'Caissière', company: 'PROSUMA', city: 'Abidjan', start: '2019', end: '2022', bullets: [] }],
  education: [{ degree: 'BTS Gestion commerciale', school: 'iupa', year: '2018' }],
  skills: ['Excel'],
  languages: [],
  interests: [],
}

describe('normalize / inSource', () => {
  it('ignore accents, casse et ponctuation, mots entiers seulement', () => {
    expect(normalize("École Supérieure d'Abidjan")).toBe('ecole superieure d abidjan')
    expect(inSource('ECOLE superieure', 'Diplômée de l’École Supérieure')).toBe(true)
    expect(inSource('Pro', 'Prosuma')).toBe(false)
    expect(inSource('', 'x')).toBe(true)
  })
})

describe('validateOutput', () => {
  it('accepte une extraction fidèle (JSON texte), accents et casse ignorés', () => {
    const r = validateOutput('parse_text', JSON.stringify(good), source)
    expect(r.ok).toBe(true)
  })
  it('rejette une entreprise absente de la source', () => {
    const bad = { ...good, experiences: [...good.experiences, { role: 'Vendeuse', company: 'Orange CI', city: '', start: '2023', end: null, bullets: [] }] }
    expect(validateOutput('parse_text', bad, source)).toEqual({ ok: false, error: 'invented company: Orange CI' })
  })
  it('rejette un diplôme ou une école inventés', () => {
    expect(validateOutput('parse_text', { ...good, education: [{ degree: 'Master Marketing', school: 'IUPA', year: '' }] }, source).ok).toBe(false)
    expect(validateOutput('parse_text', { ...good, education: [{ degree: 'BTS', school: 'HEC Paris', year: '' }] }, source).ok).toBe(false)
  })
  it('rejette JSON cassé et champs manquants ou mal typés', () => {
    expect(validateOutput('parse_text', '{"identity": ', source)).toEqual({ ok: false, error: 'invalid json' })
    expect(validateOutput('parse_text', { ...good, experiences: [{ role: 1 }] }, source).ok).toBe(false)
    expect(validateOutput('parse_text', [], source).ok).toBe(false)
    expect(validateOutput('rephrase', { texte: 'x' }, 'x').ok).toBe(false)
  })
  it('parse_image : schéma seul (pas de texte source)', () => {
    expect(validateOutput('parse_image', good, '').ok).toBe(true)
  })
  it('tailor_to_offer : { keywords, cv } avec compétences prises dans le CV seulement', () => {
    const cvSkills = sourceText('tailor_to_offer', { cv: { skills: ['Excel', 'Accueil client'] }, offer: 'o' })
    const offer = 'Nous cherchons une caissière : accueil client, maîtrise d’Excel, gestion de caisse.'
    expect(offerText('tailor_to_offer', { cv: {}, offer })).toBe(offer)
    const okOut = { keywords: ['accueil client', 'Excel', 'gestion de caisse'], cv: { profile: 'p', skills: ['accueil client', 'Excel'] } }
    expect(validateOutput('tailor_to_offer', okOut, cvSkills, offer)).toEqual({ ok: true, value: okOut })
    const bad = { keywords: ['Excel'], cv: { profile: 'p', skills: ['Python'] } }
    expect(validateOutput('tailor_to_offer', bad, cvSkills, offer).ok).toBe(false)
    expect(validateOutput('tailor_to_offer', { profile: 'p', skills: ['Excel'] }, cvSkills, offer).ok).toBe(false)
  })
  it('tailor_to_offer : mots-clés absents de l’offre écartés ; aucun mot-clé valable = refus', () => {
    const offer = 'Caissière, accueil client'
    const out = { keywords: ['accueil client', 'Python'], cv: { profile: 'p', skills: [] } }
    expect(validateOutput('tailor_to_offer', out, '', offer)).toEqual({ ok: true, value: { keywords: ['accueil client'], cv: { profile: 'p', skills: [] } } })
    expect(validateOutput('tailor_to_offer', { ...out, keywords: ['Python'] }, '', offer).ok).toBe(false)
  })
  it('rephrase : renvoie le texte', () => {
    expect(validateOutput('rephrase', '{"text":"Gestion de la caisse"}', 'caisse')).toEqual({ ok: true, value: { text: 'Gestion de la caisse' } })
  })
})

describe('prompts', () => {
  it('JSON strict, interdiction d’inventer, image en base64 inline', () => {
    const t = buildGeminiBody('parse_text', { text: source })
    expect(t.generationConfig.responseMimeType).toBe('application/json')
    expect(JSON.stringify(t)).toMatch(/N'invente JAMAIS/)
    const img = buildGeminiBody('parse_image', { image: 'QUJD', mimeType: 'image/png' })
    expect(img.contents[0].parts[1]).toEqual({ inline_data: { mime_type: 'image/png', data: 'QUJD' } })
    expect(() => buildGeminiBody('parse_text', { text: ' ' })).toThrow()
    expect(() => buildGeminiBody('parse_image', { image: 'x', mimeType: 'text/html' })).toThrow()
  })
  it('geminiText extrait le texte, lève si vide', () => {
    expect(geminiText({ candidates: [{ content: { parts: [{ text: '{"a"' }, { text: ':1}' }] } }] })).toBe('{"a":1}')
    expect(() => geminiText({})).toThrow()
  })
})
