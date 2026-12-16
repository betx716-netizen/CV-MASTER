import { SANS } from './fonts'
import { Continuation, Footer, makeHeader } from './parts'
import type { TemplateDef } from './types'

/** Magic CV « Créatif » : bandeau couleur en biais, photo carrée inclinée, nom en contour, dates en pastilles noires. */
export const creative: TemplateDef = {
  meta: {
    id: 'creative', name: 'Créatif', columns: 2, hasPhoto: true, atsSafe: false,
    preview: { band: 'accent', side: 'left', photo: 'square', footer: true },
  },
  layout: 'sidebar-left',
  headerIn: 'band',
  main: ['competences', 'experience'],
  side: ['profil', 'formation', 'langues', 'qualites', 'interets', 'outils'],
  movable: ['competences', 'outils', 'qualites', 'langues', 'interets', 'formation'],
  Header: makeHeader({ photo: 'before', contacts: 'below' }),
  Continuation,
  Footer,
  css: `
.tpl-creative { font-family: ${SANS}; color: #292524; --side-w: 40%; --page-pad: 40px 40px; --side-pad: 40px 40px; --main-bg: #fbfbfc; }
.tpl-creative .page-side { border-right: 2px solid #fafaf9; }
.tpl-creative .cv-header { position: relative; overflow: hidden; display: flex; align-items: center; gap: 40px; min-height: 192px; padding: 24px 48px;
  background: var(--accent); color: #fff; box-shadow: 0 10px 15px rgba(0,0,0,.12); }
.tpl-creative .cv-header::before { content: ""; position: absolute; top: 0; right: 0; width: 60%; height: 100%; background: rgba(0,0,0,.1);
  transform: skewX(-25deg); transform-origin: top; }
.tpl-creative .cv-header::after { content: ""; position: absolute; left: 0; bottom: 0; width: 100%; height: 30%;
  background: linear-gradient(to top, rgba(0,0,0,.2), transparent); }
.tpl-creative .cv-head-text, .tpl-creative .cv-photo { position: relative; z-index: 1; }
.tpl-creative .cv-photo { width: 144px; height: 144px; border-radius: 16px; border: 4px solid #fff; background: #fff; transform: rotate(3deg);
  box-shadow: 0 25px 50px rgba(0,0,0,.25); flex: none; }
.tpl-creative .cv-name { font-size: calc(var(--bs) * 2.5); font-weight: 900; text-transform: uppercase; letter-spacing: -0.04em; line-height: 1; margin-bottom: 4px; }
.tpl-creative .cv-first, .tpl-creative .cv-last { display: block; }
.tpl-creative .cv-last { display: inline-block; color: transparent; -webkit-text-stroke: 1px #fff; border-bottom: 2px solid #fff; padding-bottom: 4px; }
.tpl-creative .cv-title { margin-top: 4px; font-size: calc(var(--bs) * 1.2); font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; opacity: .75; }
.tpl-creative .cv-contact { margin-top: 14px; column-gap: 24px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.08em; font-size: calc(var(--bs) * 0.7); opacity: .9; }

.tpl-creative .cv-section-title { color: #c4c0bc; font-size: calc(var(--bs) * 0.7); letter-spacing: 0.1em; }
.tpl-creative .cv-text { position: relative; font-size: var(--bs); font-weight: 700; font-style: italic; color: #44403c; }
.tpl-creative .page-side [data-section="profil"][data-kind="text"] { border-left: 4px solid #f5f5f4; margin-left: -20px; padding-left: 16px; }

.tpl-creative .cv-edu { font-style: italic; border-left: 2px solid color-mix(in srgb, var(--accent) 12%, #fff); padding-left: 16px; gap: 2px; }
.tpl-creative .cv-edu .cv-dates { order: -1; font-weight: 900; text-transform: uppercase; opacity: .35; font-size: calc(var(--bs) * 0.7); }
.tpl-creative .cv-edu .cv-role { color: #292524; font-size: calc(var(--bs) * 0.8); line-height: 1.2; }
.tpl-creative .cv-edu .cv-org { font-weight: 700; text-transform: uppercase; opacity: .5; font-size: calc(var(--bs) * 0.7); }

.tpl-creative .cv-langs li { display: flex; flex-wrap: wrap; gap: 0 6px; padding: 0 0 8px; color: #44403c; font-weight: 900; text-transform: uppercase; font-size: calc(var(--bs) * 0.7); }
.tpl-creative .cv-lang-level { font-weight: 500; text-transform: none; opacity: .6; }
.tpl-creative .cv-lang-level::before { content: none; }
.tpl-creative .cv-lang-bar { display: block; flex: 0 0 100%; height: 2px; margin-top: 4px; background: linear-gradient(90deg, #1c1917 var(--lvl), #f5f5f4 var(--lvl)); }

.tpl-creative .cv-list-competences li { padding: 6px 12px; border-radius: 4px; background: #fff; border: 2px solid color-mix(in srgb, var(--accent) 12%, #fff);
  color: #57534e; font-weight: 900; text-transform: uppercase; letter-spacing: 0.08em; font-size: calc(var(--bs) * 0.7); }
.tpl-creative .cv-list-qualites { gap: 10px; }
.tpl-creative .cv-list-qualites li { padding: 8px 16px; border-radius: 4px; background: #f5f5f4; box-shadow: inset 0 2px 4px rgba(0,0,0,.05); color: #57534e;
  font-weight: 900; text-transform: uppercase; letter-spacing: 0.08em; font-size: calc(var(--bs) * 0.7); }
.tpl-creative .cv-list-interets li { color: #a8a29e; font-weight: 500; font-size: calc(var(--bs) * 0.7); }
.tpl-creative .cv-list-interets li::before { content: "#"; }
.tpl-creative .cv-list-outils li { padding: 6px 12px; border-radius: 4px; border: 2px solid var(--accent); color: var(--accent); font-weight: 700; font-size: calc(var(--bs) * 0.7); }

.tpl-creative .page-main [data-section="experience"][data-kind="item"] { padding-top: 28px; }
.tpl-creative .page-main [data-section="experience"][data-kind="bullet"] { padding-left: 24px; }
.tpl-creative .cv-item .cv-item-head { align-items: center; }
.tpl-creative .cv-item .cv-role { display: flex; align-items: center; gap: 16px; color: #292524; font-weight: 900; text-transform: uppercase;
  letter-spacing: -0.01em; font-size: calc(var(--bs) * 1.3); line-height: 1.15; }
.tpl-creative .cv-item .cv-role::before { content: ""; flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--accent);
  box-shadow: 0 0 0 2px #fff, 0 0 0 6px color-mix(in srgb, var(--accent) 20%, #fff); }
.tpl-creative .cv-item .cv-dates { padding: 4px 12px; border-radius: 4px; background: #1c1917; color: #fff; font-weight: 900; font-style: italic;
  font-size: calc(var(--bs) * 0.7); }
.tpl-creative .cv-item .cv-org { margin: 6px 0 6px 24px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; opacity: .4; font-size: calc(var(--bs) * 0.8); }
.tpl-creative .cv-bullets { font-size: calc(var(--bs) * 0.9); }

.tpl-creative .cv-foot { justify-content: center; gap: 0; min-height: 48px; background: var(--accent); color: #fff; font-weight: 900;
  letter-spacing: 0.1em; font-size: calc(var(--bs) * 0.6); }
.tpl-creative .cv-foot-page::before, .tpl-creative .cv-cont-page::before { content: " \\2014  "; white-space: pre; }
.tpl-creative .cv-cont { justify-content: center; gap: 0; min-height: 80px; background: #fafaf9; border-bottom: 2px solid color-mix(in srgb, var(--accent) 6%, #fff);
  color: #d6d3d1; letter-spacing: 0.1em; font-size: calc(var(--bs) * 0.7); font-weight: 900; }
`,
}
