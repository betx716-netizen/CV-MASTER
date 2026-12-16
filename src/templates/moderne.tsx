import { SANS } from './fonts'
import { Contacts, Photo } from './parts'
import type { HeaderProps, TemplateDef } from './types'

function ModerneHeader({ identity, withContacts }: HeaderProps) {
  return (
    <header className="cv-header">
      <div className="moderne-head-text">
        <h1 className="cv-name">
          {identity.firstName} <strong>{identity.lastName.toLocaleUpperCase('fr-FR')}</strong>
        </h1>
        {identity.title && <p className="cv-title">{identity.title}</p>}
        {withContacts && <Contacts identity={identity} />}
      </div>
      <Photo identity={identity} />
    </header>
  )
}

export const moderne: TemplateDef = {
  meta: { id: 'moderne', name: 'Moderne', columns: 1, hasPhoto: true, atsSafe: false },
  layout: 'single',
  photoInSidebar: false,
  Header: ModerneHeader,
  css: `
.tpl-moderne { font-family: ${SANS}; font-size: calc(10pt * var(--font-scale, 1)); --page-pad: 15mm 17mm; }
.tpl-moderne .cv-header { display: flex; justify-content: space-between; align-items: center; gap: 8mm;
  padding-bottom: 4mm; border-bottom: 3pt solid var(--accent); }
.tpl-moderne .cv-name { font-size: calc(25pt * var(--font-scale, 1)); font-weight: 300; }
.tpl-moderne .cv-name strong { font-weight: 700; }
.tpl-moderne .cv-title { font-size: calc(12pt * var(--font-scale, 1)); color: var(--accent); font-weight: bold; }
.tpl-moderne .cv-photo { width: 30mm; height: 30mm; border-radius: 50%; flex: none; }
.tpl-moderne .cv-section-title { display: flex; align-items: center; gap: 3mm; font-size: calc(9.5pt * var(--font-scale, 1));
  text-transform: uppercase; letter-spacing: 0.08em; color: var(--accent); }
.tpl-moderne .cv-section-title::after { content: ""; flex: 1; border-top: 0.75pt solid #999; }
.tpl-moderne .cv-tags { display: flex; flex-wrap: wrap; gap: 1.5mm; }
.tpl-moderne .cv-tags li { border: 0.75pt solid #888; border-radius: 3mm; padding: 0.5mm 2.5mm; font-size: calc(9pt * var(--font-scale, 1)); }
.tpl-moderne .cv-tags li::before { content: none; }
`,
}
