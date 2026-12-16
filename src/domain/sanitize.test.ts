import { describe, expect, it } from 'vitest'
import { cleanText } from './sanitize'

describe('cleanText', () => {
  it('retire emojis, caractères de contrôle et normalise les espaces', () => {
    expect(cleanText('Développeur 🔥  web\u0007')).toBe('Développeur web')
  })

  it("garde accents et apostrophes", () => {
    expect(cleanText("L'été")).toBe("L'été")
  })

  it('retire les emojis composés (ZWJ, variation, drapeaux)', () => {
    expect(cleanText('Équipe 👨‍👩‍👧 ✅ ❤️ 🇨🇮 ok')).toBe('Équipe ok')
  })

  it('garde les puces et tirets typographiques utiles', () => {
    expect(cleanText('Gestion – stocks • caisse')).toBe('Gestion – stocks • caisse')
  })

  it('chaîne vide', () => {
    expect(cleanText('  \t ')).toBe('')
  })
})
