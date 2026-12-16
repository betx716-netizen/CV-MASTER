import { CALIBRI } from './fonts'
import { Contacts, fullName } from './parts'
import type { HeaderProps, TemplateDef } from './types'

function NetHeader({ identity, withContacts }: HeaderProps) {
  return (
    <header className="cv-header">
      <div className="net-head-text">
        <h1 className="cv-name">{fullName(identity)}</h1>
        {identity.title && <p className="cv-title">{identity.title}</p>}
      </div>
      {withContacts && <Contacts identity={identity} />}
    </header>
  )
}

export const net: TemplateDef = {
  meta: { id: 'net', name: 'Net', columns: 1, hasPhoto: false, atsSafe: true },
  layout: 'single',
  photoInSidebar: false,
  Header: NetHeader,
  css: `
.tpl-net { font-family: ${CALIBRI}; font-size: calc(10.5pt * var(--font-scale, 1)); --page-pad: 15mm 17mm; }
.tpl-net .cv-header { display: flex; justify-content: space-between; align-items: flex-end; gap: 8mm;
  padding-bottom: 3mm; border-bottom: 2.5pt solid var(--accent); }
.tpl-net .cv-name { font-size: calc(24pt * var(--font-scale, 1)); color: var(--accent); }
.tpl-net .cv-title { text-transform: uppercase; letter-spacing: 0.08em; font-size: calc(10pt * var(--font-scale, 1)); color: #333; }
.tpl-net .cv-contact { display: block; margin: 0; text-align: right; }
.tpl-net .cv-section-title { font-size: calc(11.5pt * var(--font-scale, 1)); text-transform: uppercase; letter-spacing: 0.06em;
  background: #ececec; border-left: 1.2mm solid var(--accent); padding: 0.8mm 2.5mm; }
.tpl-net .cv-item-head { display: grid; grid-template-columns: 33mm 1fr; column-gap: 4mm; }
.tpl-net .cv-dates { order: -1; color: #333; font-weight: bold; font-size: calc(9.5pt * var(--font-scale, 1)); }
.tpl-net .cv-bullets { margin-left: 37mm; }
.tpl-net [data-kind="text"], .tpl-net [data-kind="list"] { padding-left: 2.5mm; }
`,
}
