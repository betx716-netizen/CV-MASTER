import { CAMBRIA } from './fonts'
import { StandardHeader } from './parts'
import type { TemplateDef } from './types'

export const elegant: TemplateDef = {
  meta: { id: 'elegant', name: 'Élégant', columns: 1, hasPhoto: false, atsSafe: false },
  layout: 'single',
  photoInSidebar: false,
  Header: StandardHeader,
  css: `
.tpl-elegant { font-family: ${CAMBRIA}; font-size: 10.5pt; --page-pad: 17mm 22mm; }
.tpl-elegant .cv-header { text-align: center; border-bottom: 3pt double var(--accent); padding-bottom: 4mm; }
.tpl-elegant .cv-name { font-size: 24pt; font-weight: normal; letter-spacing: 0.02em; }
.tpl-elegant .cv-title { font-size: 11pt; letter-spacing: 0.08em; text-transform: uppercase; color: #333; margin-top: 2mm; }
.tpl-elegant .cv-contact { justify-content: center; font-style: italic; }
.tpl-elegant .cv-section-title { display: flex; align-items: center; gap: 4mm; font-weight: normal;
  text-transform: uppercase; letter-spacing: 0.06em; font-size: 11pt; color: var(--accent); }
.tpl-elegant .cv-section-title::before, .tpl-elegant .cv-section-title::after { content: ""; flex: 1;
  border-top: 0.5pt solid #888; }
.tpl-elegant .cv-dates { font-style: italic; }
.tpl-elegant .cv-org { font-style: italic; }
.tpl-elegant .cv-text { text-align: justify; }
`,
}
