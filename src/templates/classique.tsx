import { GEORGIA } from './fonts'
import { StandardHeader } from './parts'
import type { TemplateDef } from './types'

export const classique: TemplateDef = {
  meta: { id: 'classique', name: 'Classique', columns: 1, hasPhoto: false, atsSafe: true },
  layout: 'single',
  photoInSidebar: false,
  Header: StandardHeader,
  css: `
.tpl-classique { font-family: ${GEORGIA}; font-size: calc(10.5pt * var(--font-scale, 1)); --page-pad: 16mm 18mm; }
.tpl-classique .cv-header { text-align: center; }
.tpl-classique .cv-name { font-size: calc(22pt * var(--font-scale, 1)); font-weight: normal; letter-spacing: 0.04em; }
.tpl-classique .cv-title { font-style: italic; color: var(--accent); font-size: calc(12pt * var(--font-scale, 1)); }
.tpl-classique .cv-contact { justify-content: center; }
.tpl-classique .cv-section-title { font-size: calc(11pt * var(--font-scale, 1)); text-transform: uppercase; letter-spacing: 0.08em;
  color: var(--accent); border-bottom: 1px solid var(--accent); padding-bottom: 1mm; }
.tpl-classique .cv-org { font-style: italic; }
`,
}
