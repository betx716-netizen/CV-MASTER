// Extraction de texte local (sans IA) d'un fichier Word ou PDF. Bibliothèques chargées à la demande.
export const MSG_SCANNED_PDF = "Ce PDF est une image sans texte : utilisez l'onglet Photo"
export const MSG_UNSUPPORTED_FILE = 'Format non pris en charge : choisissez un fichier .docx ou .pdf'
export const MSG_UNREADABLE_FILE = 'Impossible de lire ce fichier'
export const MIN_PDF_TEXT = 30

/** Erreur dont le message est déjà prêt à être affiché à l'opérateur. */
export class ExtractError extends Error {}

const kind = (f: File): 'docx' | 'pdf' | null => {
  const n = f.name.toLowerCase()
  if (n.endsWith('.docx') || f.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') return 'docx'
  if (n.endsWith('.pdf') || f.type === 'application/pdf') return 'pdf'
  return null
}

async function docxText(buf: ArrayBuffer): Promise<string> {
  const mammoth = await import('mammoth')
  return (await mammoth.extractRawText({ arrayBuffer: buf })).value
}

async function pdfText(buf: ArrayBuffer): Promise<string> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  // Version « legacy » : tourne aussi sur les vieux navigateurs des postes de cyber café.
  // Sans Worker (tests Node), pdf.js garde son worker intégré par défaut.
  if (typeof Worker !== 'undefined') {
    pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')).default
  }
  const task = pdfjs.getDocument({ data: new Uint8Array(buf) })
  const doc = await task.promise
  const pages: string[] = []
  try {
    for (let i = 1; i <= doc.numPages; i++) {
      const content = await (await doc.getPage(i)).getTextContent()
      let line = ''
      for (const item of content.items) {
        if (!('str' in item)) continue
        line += item.str
        line += item.hasEOL ? '\n' : ' '
      }
      pages.push(line)
    }
  } finally {
    await task.destroy()
  }
  return pages.join('\n')
}

/** Texte brut d'un .docx (mammoth) ou d'un .pdf (pdf.js), en local. */
export async function extractText(file: File): Promise<string> {
  const k = kind(file)
  if (!k) throw new ExtractError(MSG_UNSUPPORTED_FILE)
  let text: string
  try {
    const buf = await file.arrayBuffer()
    text = k === 'docx' ? await docxText(buf) : await pdfText(buf)
  } catch {
    throw new ExtractError(MSG_UNREADABLE_FILE)
  }
  if (k === 'pdf' && text.trim().length < MIN_PDF_TEXT) throw new ExtractError(MSG_SCANNED_PDF)
  return text
}
