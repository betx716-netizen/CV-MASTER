import { GEORGIA } from './fonts'
import { Continuation, Footer, makeHeader } from './parts'
import type { TemplateDef } from './types'

/** Magic CV « Classique » : police à empattements, en-tête centré, photo ronde en tête de colonne, titres soulignés. */
export const classic: TemplateDef = {
  meta: {
    id: 'classic', name: 'Classique', columns: 2, hasPhoto: true, atsSafe: false,
    preview: { band: 'light', side: 'left', photo: 'round', footer: true },
  },
  layout: 'sidebar-left',
  headerIn: 'band',
  photoInSidebar: true,
  main: ['competences', 'experience'],
  side: ['profil', 'formation', 'langues', 'qualites', 'interets', 'outils'],
  movable: ['competences', 'outils', 'qualites', 'langues', 'interets', 'formation'],
  Header: makeHeader({ photo: 'none', contacts: 'below' }),
  Continuation,
  Footer,
  css: `
.tpl-classic { font-family: ${GEORGIA}; color: #1c1917; --side-w: 40%; --page-pad: 40px 40px; --side-pad: 40px 40px;
  --side-bg: color-mix(in srgb, #fafaf9 10%, #fff); }
.tpl-classic .page-side { border-right: 2px solid color-mix(in srgb, var(--accent) 6%, #fff); }
.tpl-classic .cv-header { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
  min-height: 192px; padding: 24px 48px; background: color-mix(in srgb, #fafaf9 50%, #fff); border-bottom: 4px solid var(--accent); }
.tpl-classic .cv-name { color: var(--accent); font-size: calc(var(--bs) * 2.5); font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; }
.tpl-classic .cv-title { margin-top: 8px; font-size: calc(var(--bs) * 1.5); font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; opacity: .8; }
.tpl-classic .cv-contact { justify-content: center; column-gap: 32px; margin-top: 20px; font-size: calc(var(--bs) * 0.8); opacity: .7; }
.tpl-classic .page-side .cv-photo { width: 128px; height: 128px; margin: 0 auto 16px; border-radius: 50%; border: 4px solid var(--accent); }

.tpl-classic .cv-section-title { color: var(--accent); font-size: var(--bs); letter-spacing: 0.1em; padding-bottom: 8px; border-bottom: 2px solid var(--accent); }
.tpl-classic .cv-text { font-size: var(--bs); font-style: italic; text-align: justify; color: #44403c; }

.tpl-classic .cv-edu .cv-role { color: var(--accent); font-size: var(--bs); }
.tpl-classic .cv-edu .cv-org { font-weight: 600; opacity: .6; text-transform: uppercase; font-size: calc(var(--bs) * 0.8); }
.tpl-classic .cv-edu .cv-dates { font-weight: 700; font-style: italic; font-size: calc(var(--bs) * 0.7); }

.tpl-classic .cv-langs li { padding: 8px 0; border-bottom: 1px solid #f5f5f4; font-weight: 700; font-size: calc(var(--bs) * 0.8); }
.tpl-classic .cv-lang-name { font-weight: 700; }

.tpl-classic .cv-list-competences li { padding: 4px 8px; border: 1px solid #e7e5e4; border-radius: 4px; background: #fafaf9;
  font-weight: 700; font-size: calc(var(--bs) * 0.75); }
.tpl-classic .cv-list-qualites, .tpl-classic .cv-list-interets { display: block; font-style: italic; color: #44403c; font-size: calc(var(--bs) * 0.9); }
.tpl-classic .cv-list-qualites li, .tpl-classic .cv-list-interets li { display: inline; }
.tpl-classic .cv-list-qualites li + li::before, .tpl-classic .cv-list-interets li + li::before { content: ", "; }
.tpl-classic .cv-list-outils li { font-weight: 700; border-bottom: 1px solid #e7e5e4; font-size: calc(var(--bs) * 0.8); }

.tpl-classic .page-main [data-section="experience"]:is([data-kind="item"], [data-kind="bullet"]) {
  padding-left: 24px; border-left: 4px solid color-mix(in srgb, var(--accent) 12%, #fff); }
.tpl-classic .page-main [data-section="experience"][data-kind="item"] { padding-top: 24px; }
.tpl-classic .cv-item .cv-role { color: #1c1917; font-size: calc(var(--bs) * 1.2); line-height: 1.2; }
.tpl-classic .cv-item .cv-dates { font-weight: 900; text-transform: uppercase; opacity: .5; font-size: calc(var(--bs) * 0.7); }
.tpl-classic .cv-item .cv-org { margin-top: 4px; color: var(--accent); font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: calc(var(--bs) * 0.9); }
.tpl-classic .cv-bullets { color: #44403c; font-size: calc(var(--bs) * 0.9); line-height: 1.7; }

.tpl-classic .cv-foot { justify-content: center; gap: 0; min-height: 48px; background: var(--accent); color: #fff; letter-spacing: 0.1em; font-weight: 700; }
.tpl-classic .cv-foot-page::before { content: " \\2014  "; white-space: pre; }
.tpl-classic .cv-cont { justify-content: center; min-height: 80px; border-bottom: 2px solid color-mix(in srgb, var(--accent) 12%, #fff);
  background: color-mix(in srgb, #fafaf9 30%, #fff); opacity: .8; }
.tpl-classic .cv-cont-page::before { content: " \\2014  "; white-space: pre; }
.tpl-classic .cv-cont { gap: 0; }
`,
}
