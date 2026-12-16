import { SANS } from './fonts'
import { StandardHeader } from './parts'
import type { TemplateDef } from './types'

export const sobre: TemplateDef = {
  meta: { id: 'sobre', name: 'Sobre', columns: 1, hasPhoto: false, atsSafe: true },
  layout: 'single',
  photoInSidebar: false,
  Header: StandardHeader,
  css: `
.tpl-sobre { font-family: ${SANS}; font-size: calc(10pt * var(--font-scale, 1)); --page-pad: 18mm 20mm; }
.tpl-sobre .cv-header { border-bottom: 0.75pt solid #222; padding-bottom: 4mm; }
.tpl-sobre .cv-name { font-size: calc(20pt * var(--font-scale, 1)); }
.tpl-sobre .cv-title { color: #444; }
.tpl-sobre .cv-contact { color: #333; }
.tpl-sobre .cv-contact li + li::before { content: "|"; margin-right: 5mm; color: #999; }
.tpl-sobre .cv-contact { column-gap: 5mm; }
.tpl-sobre [data-kind="title"] { padding-top: 6mm; }
.tpl-sobre .cv-section-title { font-size: calc(11pt * var(--font-scale, 1)); color: var(--accent); }
.tpl-sobre .cv-org { color: #333; }
.tpl-sobre .cv-tags { display: block; }
.tpl-sobre .cv-tags li { display: inline; padding: 0; }
.tpl-sobre .cv-tags li::before { content: none; }
.tpl-sobre .cv-tags li + li::before { content: ", "; margin: 0; color: inherit; }
`,
}
