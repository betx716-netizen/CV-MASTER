// Prompts Gemini et corps de requête : logique pure (aucune API Deno), testable sous Vitest.
import type { AiAction } from './quota.ts'

const RULES = `Règles absolues :
- Réponds UNIQUEMENT par un objet JSON strict, sans texte autour, sans balises Markdown.
- Français professionnel, clair, sans faute.
- N'invente JAMAIS d'expérience, d'entreprise, d'école, de diplôme ni de compétence. Recopie les noms tels qu'ils apparaissent dans la source.
- Si une information est absente, laisse la chaîne vide ("") ou la liste vide ([]).`

const CV_SHAPE = `{"identity":{"firstName":"","lastName":"","title":"","phone":"","email":"","city":"","website":""},"profile":"","experiences":[{"role":"","company":"","city":"","start":"AAAA","end":"AAAA ou null si en cours","bullets":[""]}],"education":[{"degree":"","school":"","year":""}],"skills":[""],"itTools":[""],"softSkills":[""],"languages":[{"name":"","level":""}],"interests":[""]}`

export type GeminiPart = { text: string } | { inline_data: { mime_type: string; data: string } }
export type GeminiBody = {
  contents: { role: 'user'; parts: GeminiPart[] }[]
  generationConfig: { responseMimeType: 'application/json'; temperature: number }
}

const asObj = (x: unknown): Record<string, unknown> => (typeof x === 'object' && x !== null ? (x as Record<string, unknown>) : {})
const asStr = (x: unknown): string => (typeof x === 'string' ? x : '')

/** Texte source contre lequel validateOutput vérifie l'absence d'invention. */
export function sourceText(action: AiAction, input: unknown): string {
  const i = asObj(input)
  switch (action) {
    case 'parse_text':
    case 'rephrase':
      return asStr(i.text)
    case 'parse_image':
      return ''
    case 'tailor_to_offer': {
      const cv = asObj(i.cv)
      return Array.isArray(cv.skills) ? cv.skills.filter((s) => typeof s === 'string').join('\n') : ''
    }
  }
}

/** Texte de l'offre d'emploi (tailor_to_offer) : les mots-clés renvoyés doivent en provenir. */
/** CV d'origine envoyé avec la demande tailor_to_offer (référence de l'anti-invention). */
export function originalCv(action: AiAction, input: unknown): unknown {
  return action === 'tailor_to_offer' ? asObj(input).cv : undefined
}

export function offerText(action: AiAction, input: unknown): string {
  return action === 'tailor_to_offer' ? asStr(asObj(input).offer) : ''
}

/** Construit le corps generateContent. Lève si l'entrée est inutilisable. */
export function buildGeminiBody(action: AiAction, input: unknown): GeminiBody {
  const i = asObj(input)
  let parts: GeminiPart[]
  switch (action) {
    case 'parse_text': {
      const text = asStr(i.text)
      if (!text.trim()) throw new Error('empty text')
      parts = [{ text: `${RULES}\n\nExtrais les informations de ce CV ou de ces notes et renvoie ce JSON : ${CV_SHAPE}\n\nSource :\n"""${text}"""` }]
      break
    }
    case 'parse_image': {
      const data = asStr(i.image)
      const mime = asStr(i.mimeType) || 'image/jpeg'
      if (!data || !/^image\/(jpeg|png|webp)$/.test(mime)) throw new Error('bad image')
      parts = [
        { text: `${RULES}\n\nLis ce CV photographié et renvoie ce JSON : ${CV_SHAPE}\nNe recopie que ce qui est lisible sur l'image.` },
        { inline_data: { mime_type: mime, data } },
      ]
      break
    }
    case 'rephrase': {
      const text = asStr(i.text)
      if (!text.trim()) throw new Error('empty text')
      parts = [{ text: `${RULES}\n\nReformule ce texte de CV de façon professionnelle et concise, sans ajouter de fait nouveau. Renvoie {"text":""}.\n\nTexte :\n"""${text}"""` }]
      break
    }
    case 'tailor_to_offer': {
      const offer = asStr(i.offer)
      if (!offer.trim() || !i.cv) throw new Error('missing offer or cv')
      parts = [{
        text: `${RULES}\n\nAdapte ce CV à l'offre. 1) Relève les mots-clés importants de l'offre (compétences, outils, métiers, 15 maximum), recopiés tels qu'ils apparaissent dans l'offre. 2) Réécris le profil (3 phrases maximum) et les puces d'expérience en intégrant ces mots-clés UNIQUEMENT s'ils correspondent à ce que le CV montre déjà ; ne rajoute aucun fait, outil ou compétence absent du CV. 3) Ordonne les compétences PARMI celles du CV uniquement. Pour les expériences, renvoie seulement l'id et les puces réécrites (jamais plus de puces qu'à l'origine ; poste, entreprise et dates inchangés). Renvoie {"keywords":[""],"cv":{"profile":"","skills":[""],"experiences":[{"id":"","bullets":[""]}]}}.\n\nCV :\n${JSON.stringify(i.cv)}\n\nOffre :\n"""${offer}"""`,
      }]
      break
    }
  }
  return { contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } }
}

/** Extrait le texte JSON renvoyé par Gemini. Lève si la réponse est vide. */
export function geminiText(response: unknown): string {
  const cand = asObj(response).candidates
  const parts = Array.isArray(cand) ? asObj(asObj(cand[0]).content).parts : undefined
  const text = Array.isArray(parts) ? parts.map((p) => asStr(asObj(p).text)).join('') : ''
  if (!text) throw new Error('empty gemini response')
  return text
}
