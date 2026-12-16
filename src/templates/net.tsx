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
.tpl-net { font-family: ${CALIBRI}; font-size: 10.5pt; --page-pad: 15mm 17mm; }
.tpl-net .cv-header { display: flex; justify-content: space-between; align-items: flex-end; gap: 8mm;
  padding-bottom: 3mm; border-bottom: 2.5pt solid var(--accent); }
.tpl-net .cv-name { font-size: 24pt; color: var(--accent); }
.tpl-net .cv-title { text-transform: uppercase; letter-spacing: 0.08em; font-size: 10pt; color: #333; }
.tpl-net .cv-contact { display: block; margin: 0; text-align: right; }
.tpl-net .cv-section-title { font-size: 11.5pt; text-transform: uppercase; letter-spacing: 0.06em;
  background: #ececec; border-left: 1.2mm solid var(--accent); padding: 0.8mm 2.5mm; }
.tpl-net .cv-item-head { display: grid; grid-template-columns: 33mm 1fr; column-gap: 4mm; }
.tpl-net .cv-dates { order: -1; color: #333; font-weight: bold; font-size: 9.5pt; }
.tpl-net .cv-bullets { margin-left: 37mm; }
.tpl-net [data-kind="text"], .tpl-net [data-kind="list"] { padding-left: 2.5mm; }
`,
}
