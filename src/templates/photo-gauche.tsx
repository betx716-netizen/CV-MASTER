import { SANS } from './fonts'
import { fullName } from './parts'
import type { HeaderProps, TemplateDef } from './types'

function PhotoGaucheHeader({ identity }: HeaderProps) {
  return (
    <header className="cv-header">
      <h1 className="cv-name">{fullName(identity)}</h1>
      {identity.title && <p className="cv-title">{identity.title}</p>}
    </header>
  )
}

export const photoGauche: TemplateDef = {
  meta: { id: 'photo-gauche', name: 'Photo à gauche', columns: 2, hasPhoto: true, atsSafe: false },
  layout: 'sidebar-left',
  photoInSidebar: true,
  Header: PhotoGaucheHeader,
  css: `
.tpl-photo-gauche { font-family: ${SANS}; font-size: calc(10pt * var(--font-scale, 1)); --side-w: 64mm; --page-pad: 16mm 15mm 16mm 10mm;
  --side-pad: 16mm 8mm; --side-bg: color-mix(in srgb, var(--accent) 9%, #fff); }
.tpl-photo-gauche .cv-header { border-left: 1.5mm solid var(--accent); padding-left: 4mm; }
.tpl-photo-gauche .cv-name { font-size: calc(23pt * var(--font-scale, 1)); }
.tpl-photo-gauche .cv-title { font-size: calc(12pt * var(--font-scale, 1)); color: var(--accent); font-weight: bold; }
.tpl-photo-gauche .cv-section-title { font-size: calc(11.5pt * var(--font-scale, 1)); text-transform: uppercase; letter-spacing: 0.05em;
  color: var(--accent); border-bottom: 0.75pt solid #999; padding-bottom: 0.8mm; }
.tpl-photo-gauche .page-side .cv-photo { display: block; width: 38mm; height: 38mm; border-radius: 50%;
  margin: 0 auto 2mm; border: 1mm solid #fff; }
.tpl-photo-gauche .page-side .cv-section-title { font-size: calc(10pt * var(--font-scale, 1)); border-bottom-color: var(--accent); }
`,
}
