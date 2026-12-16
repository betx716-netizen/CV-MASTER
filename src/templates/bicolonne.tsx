import { CALIBRI } from './fonts'
import { StandardHeader } from './parts'
import type { TemplateDef } from './types'

export const bicolonne: TemplateDef = {
  meta: { id: 'bicolonne', name: 'Bicolonne', columns: 2, hasPhoto: false, atsSafe: false },
  layout: 'sidebar-right',
  photoInSidebar: false,
  Header: StandardHeader,
  css: `
.tpl-bicolonne { font-family: ${CALIBRI}; font-size: 10.5pt; --side-w: 62mm; --page-pad: 16mm 9mm 16mm 15mm;
  --side-pad: 16mm 9mm; --side-bg: #f1f1f1; }
.tpl-bicolonne .cv-name { font-size: 24pt; color: var(--accent); }
.tpl-bicolonne .cv-title { font-size: 12.5pt; color: #333; }
.tpl-bicolonne .cv-header { padding-bottom: 2mm; }
.tpl-bicolonne .cv-section-title { font-size: 12pt; color: var(--accent); border-bottom: 1.5pt solid var(--accent);
  padding-bottom: 0.8mm; }
.tpl-bicolonne .page-side { border-left: 0.75pt solid #d0d0d0; }
.tpl-bicolonne .page-side .cv-section-title { font-size: 10.5pt; text-transform: uppercase; letter-spacing: 0.06em;
  border-bottom-width: 0.75pt; }
`,
}
