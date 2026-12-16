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
.tpl-moderne { font-family: ${SANS}; font-size: 10pt; --page-pad: 15mm 17mm; }
.tpl-moderne .cv-header { display: flex; justify-content: space-between; align-items: center; gap: 8mm;
  padding-bottom: 4mm; border-bottom: 3pt solid var(--accent); }
.tpl-moderne .cv-name { font-size: 25pt; font-weight: 300; }
.tpl-moderne .cv-name strong { font-weight: 700; }
.tpl-moderne .cv-title { font-size: 12pt; color: var(--accent); font-weight: bold; }
.tpl-moderne .cv-photo { width: 30mm; height: 30mm; border-radius: 50%; flex: none; }
.tpl-moderne .cv-section-title { display: flex; align-items: center; gap: 3mm; font-size: 9.5pt;
  text-transform: uppercase; letter-spacing: 0.08em; color: var(--accent); }
.tpl-moderne .cv-section-title::after { content: ""; flex: 1; border-top: 0.75pt solid #999; }
.tpl-moderne .cv-tags { display: flex; flex-wrap: wrap; gap: 1.5mm; }
.tpl-moderne .cv-tags li { border: 0.75pt solid #888; border-radius: 3mm; padding: 0.5mm 2.5mm; font-size: 9pt; }
.tpl-moderne .cv-tags li::before { content: none; }
`,
}
