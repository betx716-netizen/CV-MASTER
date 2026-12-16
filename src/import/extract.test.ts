import { Document, Packer, Paragraph } from 'docx'
import { describe, expect, it } from 'vitest'
import { extractText, MSG_SCANNED_PDF, MSG_UNSUPPORTED_FILE } from './extract'

async function docxFile(lines: string[]): Promise<File> {
  const doc = new Document({ sections: [{ children: lines.map((l) => new Paragraph(l)) }] })
  const buf = await Packer.toBuffer(doc)
  return new File([new Uint8Array(buf)], 'cv.docx')
}

/** PDF minimal d'une page ; xref approximatif, pdf.js le reconstruit. */
function pdfFile(text: string): File {
  const stream = text ? `BT /F1 12 Tf 50 700 Td (${text}) Tj ET` : ''
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let body = '%PDF-1.4\n'
  const offsets: number[] = []
  objs.forEach((o, i) => {
    offsets.push(body.length)
    body += `${i + 1} 0 obj\n${o}\nendobj\n`
  })
  const xref = body.length
  body += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`
  body += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return new File([body], 'cv.pdf', { type: 'application/pdf' })
}

describe('extractText', () => {
  it('lit le texte d\'un .docx (contient « Licence »)', async () => {
    const text = await extractText(await docxFile(['Awa Koné', 'Licence en Commerce International']))
    expect(text).toContain('Licence')
    expect(text).toContain('Awa Koné')
  })

  it('lit le texte d\'un .pdf avec couche texte', async () => {
    const text = await extractText(pdfFile('Licence en Commerce International - IUPA Abidjan 2024'))
    expect(text).toContain('Licence en Commerce International')
  })

  it('PDF scanné (moins de 30 caractères) : demande d\'utiliser l\'onglet Photo', async () => {
    await expect(extractText(pdfFile(''))).rejects.toThrow(MSG_SCANNED_PDF)
    await expect(extractText(pdfFile('Page 1'))).rejects.toThrow(MSG_SCANNED_PDF)
  })

  it('format non pris en charge', async () => {
    await expect(extractText(new File(['x'], 'cv.txt'))).rejects.toThrow(MSG_UNSUPPORTED_FILE)
  })
})
