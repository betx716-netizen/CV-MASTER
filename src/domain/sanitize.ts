const WHITESPACE = /[\s\u00a0]+/gu
const EMOJI_PARTS = /[\p{Extended_Pictographic}\p{Regional_Indicator}\u{1F3FB}-\u{1F3FF}\u20e3]/gu
// Contrôles (Cc) et invisibles de formatage (Cf : ZWJ, sélecteur de variation exclu car Mn, BOM...)
const CONTROL_AND_INVISIBLE = /[\p{Cc}\p{Cf}\ufe0f]/gu

/** Nettoie un texte collé (WhatsApp, Word) : sans emojis ni caractères de contrôle, accents conservés, espaces normalisés. */
export function cleanText(s: string): string {
  return s
    .replace(WHITESPACE, ' ')
    .replace(EMOJI_PARTS, '')
    .replace(CONTROL_AND_INVISIBLE, '')
    .replace(WHITESPACE, ' ')
    .trim()
}
