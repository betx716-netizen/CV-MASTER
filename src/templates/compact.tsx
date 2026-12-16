import { SANS } from './fonts'
import { Contacts, fullName } from './parts'
import type { HeaderProps, TemplateDef } from './types'

function CompactHeader({ identity, withContacts }: HeaderProps) {
  return (
    <header className="cv-header">
      <div>
        <h1 className="cv-name">{fullName(identity)}</h1>
        {identity.title && <p className="cv-title">{identity.title}</p>}
      </div>
      {withContacts && <Contacts identity={identity} />}
    </header>
  )
}

export const compact: TemplateDef = {
  meta: { id: 'compact', name: 'Compact', columns: 1, hasPhoto: false, atsSafe: false },
  layout: 'single',
  photoInSidebar: false,
  Header: CompactHeader,
  css: `
.tpl-compact { font-family: ${SANS}; font-size: calc(9pt * var(--font-scale, 1)); line-height: 1.32; --page-pad: 11mm 13mm; }
.tpl-compact .cv-header { display: flex; justify-content: space-between; align-items: center; gap: 6mm;
  background: #f0f0f0; border-top: 1.2mm solid var(--accent); padding: 3mm 4mm; }
.tpl-compact .cv-name { font-size: calc(17pt * var(--font-scale, 1)); }
.tpl-compact .cv-title { font-size: calc(10pt * var(--font-scale, 1)); color: var(--accent); font-weight: bold; margin-top: 0.5mm; }
.tpl-compact .cv-contact { display: block; margin: 0; text-align: right; font-size: calc(8.5pt * var(--font-scale, 1)); }
.tpl-compact [data-kind="title"] { padding-top: 3.5mm; padding-bottom: 1mm; }
.tpl-compact [data-kind="item"] { padding-top: 1.2mm; }
.tpl-compact .cv-section-title { font-size: calc(9.5pt * var(--font-scale, 1)); text-transform: uppercase; letter-spacing: 0.08em;
  color: var(--accent); border-bottom: 0.75pt solid var(--accent); }
.tpl-compact .cv-org { display: inline; }
.tpl-compact .cv-org::before { content: " — "; }
.tpl-compact .cv-dates { font-size: calc(8.5pt * var(--font-scale, 1)); }
.tpl-compact .cv-bullets li { padding: 0; }
.tpl-compact .cv-tags { grid-template-columns: repeat(4, 1fr); }
`,
}
