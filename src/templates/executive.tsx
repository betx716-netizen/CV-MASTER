import { GEORGIA } from './fonts'
import { Continuation, Footer, makeHeader } from './parts'
import type { TemplateDef } from './types'

/** Magic CV « Executive » (Direction) : serif, filet de couleur en haut, grand nom, jauges d'expertise, une colonne. */
export const executive: TemplateDef = {
  meta: {
    id: 'executive', name: 'Direction', columns: 1, hasPhoto: true, atsSafe: true,
    preview: { band: 'light', side: null, photo: 'round', footer: false },
  },
  layout: 'single',
  headerIn: 'band',
  main: ['profil', 'experience', 'formation', 'competences', 'outils', 'qualites', 'langues', 'interets'],
  side: [],
  Header: makeHeader({ photo: 'after', contacts: 'below' }),
  Continuation,
  Footer,
  css: `
.tpl-executive { font-family: ${GEORGIA}; color: #1c1917; --page-pad: 44px 64px; --main-bg: color-mix(in srgb, #fafaf9 50%, #fff); }
.tpl-executive .cv-header { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 24px; min-height: 192px;
  padding: 40px 64px 24px; background: color-mix(in srgb, #fafaf9 50%, #fff); border-bottom: 2px solid #f5f5f4; border-top: 16px solid var(--accent); }
.tpl-executive .cv-head-text { max-width: 72%; }
.tpl-executive .cv-name { font-size: calc(var(--bs) * 3); font-weight: 900; letter-spacing: -0.01em; line-height: 1; text-transform: uppercase; }
.tpl-executive .cv-last { color: var(--accent); }
.tpl-executive .cv-name::after { content: ""; display: block; width: 96px; height: 6px; margin: 12px 0 14px; border-radius: 999px; background: var(--accent); }
.tpl-executive .cv-title { color: #57534e; opacity: .8; font-size: calc(var(--bs) * 1.5); font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; }
.tpl-executive .cv-contact { color: #57534e; font-size: calc(var(--bs) * 0.8); --ico: var(--accent); }
.tpl-executive .cv-photo { width: 144px; height: 144px; border-radius: 50%; border: 8px solid #fff; box-shadow: 0 10px 25px rgba(0,0,0,.15); flex: none; }

.tpl-executive .cv-block[data-kind="title"] { padding-top: 32px; padding-bottom: 16px; }
.tpl-executive .cv-section-title { display: flex; align-items: center; gap: 12px; color: #a8a29e; font-weight: 400; font-size: calc(var(--bs) * 0.7);
  padding-bottom: 8px; border-bottom: 1px solid #e7e5e4; }
.tpl-executive .cv-section-title::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--accent); flex: none; }
.tpl-executive .cv-text { color: #44403c; font-size: calc(var(--bs) * 1.1); font-weight: 500; font-style: italic; text-align: justify; }

.tpl-executive [data-section="experience"][data-kind="item"] { padding-top: 30px; }
.tpl-executive [data-section="experience"][data-kind="bullet"] { padding-left: 32px; border-left: 2px solid #f5f5f4; margin-left: 2px; }
.tpl-executive .cv-item .cv-role { color: #1c1917; font-weight: 900; font-size: calc(var(--bs) * 1.3); }
.tpl-executive .cv-item .cv-dates { color: #a8a29e; font-weight: 700; font-size: calc(var(--bs) * 0.8); }
.tpl-executive .cv-item .cv-org { margin: 6px 0 10px; color: var(--accent); font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; font-size: var(--bs); }
.tpl-executive .cv-bullets { color: #57534e; font-size: calc(var(--bs) * 0.9); line-height: 1.8; text-align: justify; }

.tpl-executive .cv-edu { gap: 2px; }
.tpl-executive .cv-edu .cv-role { font-weight: 900; color: #1c1917; font-size: calc(var(--bs) * 0.9); }
.tpl-executive .cv-edu .cv-org { color: #a8a29e; font-weight: 700; text-transform: uppercase; font-size: calc(var(--bs) * 0.7); }
.tpl-executive .cv-edu .cv-dates { color: var(--accent); font-weight: 900; font-style: italic; font-size: calc(var(--bs) * 0.7); }
.tpl-executive [data-section="formation"][data-kind="item"] { padding-top: 16px; }

.tpl-executive .cv-list-competences { display: grid; grid-template-columns: 1fr 1fr; column-gap: 48px; row-gap: 14px; }
.tpl-executive .cv-list-competences li { color: #44403c; font-weight: 900; text-transform: uppercase; letter-spacing: -0.01em; font-size: calc(var(--bs) * 0.8); }
.tpl-executive .cv-list-competences li::after { content: ""; display: block; height: 4px; margin-top: 6px; border: 1px solid #f5f5f4; border-radius: 999px;
  background: linear-gradient(90deg, var(--accent) var(--rank), #fff var(--rank)); }
.tpl-executive .cv-list-qualites li { padding: 4px 12px; background: #fff; border: 1px solid #f5f5f4; border-radius: 4px; box-shadow: 0 1px 2px rgba(0,0,0,.05);
  color: #57534e; font-weight: 700; font-size: calc(var(--bs) * 0.8); }
.tpl-executive .cv-list-interets li { padding: 4px 12px; background: #fafaf9; color: #a8a29e; font-style: italic; font-weight: 700; font-size: calc(var(--bs) * 0.8); }
.tpl-executive .cv-list-interets li::before { content: "#"; }
.tpl-executive .cv-list-outils li { padding: 6px 12px; border: 2px solid var(--accent); color: var(--accent); font-weight: 700; font-size: calc(var(--bs) * 0.8); }
.tpl-executive .cv-langs { display: grid; grid-template-columns: 1fr 1fr; column-gap: 48px; }
.tpl-executive .cv-langs li { display: flex; align-items: center; gap: 6px; padding: 5px 0; color: #57534e; font-weight: 900; text-transform: uppercase; font-size: calc(var(--bs) * 0.7); }
.tpl-executive .cv-lang-level { font-weight: 400; text-transform: none; font-style: italic; }
.tpl-executive .cv-langs li::after { content: ""; margin-left: auto; width: 8px; height: 8px; border-radius: 50%; background: var(--accent); flex: none; }

.tpl-executive .cv-foot { justify-content: center; gap: 0; min-height: 48px; border-top: 1px solid #f5f5f4; color: #a8a29e; font-weight: 900;
  letter-spacing: 0.1em; font-size: calc(var(--bs) * 0.6); }
.tpl-executive .cv-foot-page::before, .tpl-executive .cv-cont-page::before { content: " \\2014  "; white-space: pre; }
.tpl-executive .cv-cont { justify-content: center; gap: 0; min-height: 80px; border-bottom: 1px solid #e7e5e4; background: color-mix(in srgb, #fafaf9 50%, #fff);
  color: #c4c0bc; letter-spacing: 0.1em; }
`,
}
