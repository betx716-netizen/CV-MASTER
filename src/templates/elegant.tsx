import { SANS } from './fonts'
import { Continuation, Footer, makeHeader } from './parts'
import type { TemplateDef } from './types'

/** Magic CV « Élégant » : en-tête blanc à halos colorés, grande photo ronde, jauges de langues, frise ponctuée. */
export const elegant: TemplateDef = {
  meta: {
    id: 'elegant', name: 'Élégant', columns: 2, hasPhoto: true, atsSafe: false,
    preview: { band: 'light', side: 'left', photo: 'round', footer: true },
  },
  layout: 'sidebar-left',
  headerIn: 'band',
  main: ['experience'],
  side: ['profil', 'formation', 'langues', 'competences', 'qualites', 'interets', 'outils'],
  movable: ['competences', 'outils', 'qualites', 'langues', 'interets', 'formation'],
  Header: makeHeader({ photo: 'before', contacts: 'below' }),
  Continuation,
  Footer,
  css: `
.tpl-elegant { font-family: ${SANS}; color: #292524; --side-w: 40%; --page-pad: 40px 40px; --side-pad: 40px 40px;
  --main-bg: color-mix(in srgb, #fafaf9 30%, #fff); }
.tpl-elegant .page-side { border-right: 1px solid #f5f5f4; }
.tpl-elegant .cv-header { position: relative; overflow: hidden; display: flex; align-items: center; gap: 32px; min-height: 192px; padding: 24px 48px;
  background: #fff; border-bottom: 4px solid var(--accent); box-shadow: 0 4px 6px rgba(0,0,0,.08); }
.tpl-elegant .cv-header::before { content: ""; position: absolute; inset: 0; opacity: .1;
  background: radial-gradient(circle at 20% 50%, var(--accent) 0%, transparent 50%), radial-gradient(circle at 80% 20%, var(--accent) 0%, transparent 30%); }
.tpl-elegant .cv-header::after { content: ""; position: absolute; top: -80px; right: -80px; width: 256px; height: 256px; border-radius: 50%;
  background: var(--accent); opacity: .05; }
.tpl-elegant .cv-head-text, .tpl-elegant .cv-photo { position: relative; z-index: 1; }
.tpl-elegant .cv-photo { width: 144px; height: 144px; border-radius: 50%; border: 4px solid #fff; box-shadow: 0 10px 25px rgba(0,0,0,.18); flex: none; }
.tpl-elegant .cv-name { color: var(--accent); font-size: calc(var(--bs) * 2.5); font-weight: 800; text-transform: uppercase; letter-spacing: -0.01em; }
.tpl-elegant .cv-title { color: var(--accent); opacity: .8; font-size: calc(var(--bs) * 1.5); font-weight: 500; }
.tpl-elegant .cv-contact { margin-top: 14px; color: var(--accent); font-weight: 500; font-size: calc(var(--bs) * 0.8); column-gap: 24px; }

.tpl-elegant .cv-section-title { color: var(--accent); font-size: calc(var(--bs) * 1.2); font-weight: 700; letter-spacing: 0;
  padding-bottom: 4px; border-bottom: 2px solid color-mix(in srgb, var(--accent) 12%, #fff); }
.tpl-elegant .cv-text { font-size: var(--bs); font-style: italic; color: #57534e; }

.tpl-elegant .cv-edu { position: relative; padding-left: 24px; }
.tpl-elegant .cv-edu::before { content: ""; position: absolute; left: 0; top: 6px; width: 8px; height: 8px; border-radius: 50%; background: var(--accent); }
.tpl-elegant .cv-edu .cv-role { color: var(--accent); font-size: var(--bs); }
.tpl-elegant .cv-edu .cv-org { color: #78716c; font-weight: 600; font-size: calc(var(--bs) * 0.8); }
.tpl-elegant .cv-edu .cv-dates { opacity: .6; font-weight: 500; font-size: calc(var(--bs) * 0.7); }

.tpl-elegant .cv-langs li { display: flex; flex-wrap: wrap; justify-content: space-between; padding: 0 0 10px; font-weight: 700; font-size: calc(var(--bs) * 0.8); }
.tpl-elegant .cv-lang-level { opacity: .6; }
.tpl-elegant .cv-lang-level::before { content: none; }
.tpl-elegant .cv-lang-bar { display: block; flex: 0 0 100%; height: 6px; margin-top: 4px; border-radius: 999px;
  background: linear-gradient(90deg, var(--accent) var(--lvl), #f5f5f4 var(--lvl)); }

.tpl-elegant .cv-list-competences { display: block; }
.tpl-elegant .cv-list-competences li { display: flex; align-items: center; gap: 12px; padding: 5px 0; color: #44403c; font-weight: 500; font-size: var(--bs); }
.tpl-elegant .cv-list-competences li::before { content: "\\2192"; display: inline-flex; align-items: center; justify-content: center; flex: none;
  width: 20px; height: 20px; border-radius: 50%; background: var(--accent); color: #fff; font-size: 11px; font-weight: 700; }
.tpl-elegant .cv-list-qualites li { padding: 6px 12px; border-radius: 999px; background: #fff; border: 1px solid #e7e5e4; box-shadow: 0 1px 2px rgba(0,0,0,.05);
  color: #57534e; font-weight: 700; font-size: calc(var(--bs) * 0.7); }
.tpl-elegant .cv-list-interets li { padding: 6px 12px; border-radius: 999px; background: #fafaf9; color: #78716c; font-style: italic; font-weight: 500;
  font-size: calc(var(--bs) * 0.7); }
.tpl-elegant .cv-list-outils li { padding: 6px 12px; border-radius: 8px; background: #f5f5f4; color: #57534e; font-weight: 700; font-size: calc(var(--bs) * 0.8); }

.tpl-elegant .page-main [data-section="experience"]:is([data-kind="item"], [data-kind="bullet"]) {
  position: relative; margin-left: 8px; padding-left: 18px; border-left: 2px solid color-mix(in srgb, var(--accent) 12%, #fff); }
.tpl-elegant .page-main [data-section="experience"][data-kind="item"] { padding-top: 24px; }
.tpl-elegant .page-main [data-section="experience"][data-kind="item"]::before { content: ""; position: absolute; left: -9px; top: 26px;
  width: 16px; height: 16px; border-radius: 50%; background: var(--accent); border: 2px solid #fff; box-shadow: 0 1px 2px rgba(0,0,0,.1); }
.tpl-elegant .cv-item .cv-role { color: var(--accent); font-size: calc(var(--bs) * 1.1); }
.tpl-elegant .cv-item .cv-dates { padding: 3px 8px; border-radius: 4px; background: #fff; border: 1px solid #f5f5f4; box-shadow: 0 1px 2px rgba(0,0,0,.06);
  font-weight: 700; font-size: calc(var(--bs) * 0.75); }
.tpl-elegant .cv-item .cv-org { margin: 2px 0 4px; color: #78716c; font-weight: 600; font-size: calc(var(--bs) * 0.9); }
.tpl-elegant .cv-bullets { font-size: calc(var(--bs) * 0.85); }

.tpl-elegant .cv-foot { justify-content: center; gap: 0; min-height: 48px; background: var(--accent); color: #fff; font-weight: 700;
  letter-spacing: 0.1em; font-size: calc(var(--bs) * 0.6); }
.tpl-elegant .cv-foot-page::before, .tpl-elegant .cv-cont-page::before { content: " \\2014  "; white-space: pre; }
.tpl-elegant .cv-cont { justify-content: center; gap: 0; min-height: 80px; border-bottom: 1px solid #e7e5e4; box-shadow: 0 1px 2px rgba(0,0,0,.05);
  color: var(--accent); opacity: .35; }
`,
}
