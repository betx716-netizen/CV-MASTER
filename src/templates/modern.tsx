import { SANS } from './fonts'
import { Continuation, Footer, makeHeader } from './parts'
import type { TemplateDef } from './types'

/** Magic CV « Moderne » : bandeau couleur, photo ronde cerclée d'or, colonne gauche claire, frise d'expériences. */
export const modern: TemplateDef = {
  meta: {
    id: 'modern', name: 'Moderne', columns: 2, hasPhoto: true, atsSafe: false,
    preview: { band: 'accent', side: 'left', photo: 'round', footer: true },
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
.tpl-modern { font-family: ${SANS}; --side-w: 40%; --side-bg: #fafaf9; --page-pad: 32px 32px; --side-pad: 32px 32px; --ico: var(--gold); }
.tpl-modern .page-side { border-right: 1px solid #f5f5f4; }
.tpl-modern .cv-header { position: relative; overflow: hidden; display: flex; align-items: center; gap: 40px;
  min-height: 192px; padding: 24px 48px; background: var(--accent); color: #fff; }
.tpl-modern .cv-header::before { content: ""; position: absolute; top: 0; right: -25%; width: 50%; height: 100%;
  background: #fff; opacity: 0.05; transform: skewX(30deg); }
.tpl-modern .cv-head-text { position: relative; display: flex; flex-direction: column; gap: 4px; }
.tpl-modern .cv-photo { position: relative; width: 128px; height: 128px; border-radius: 50%; border: 4px solid var(--gold); flex: none;
  box-shadow: 0 20px 40px rgba(0,0,0,.3); }
.tpl-modern .cv-name { font-size: calc(var(--bs) * 2.2); font-weight: 900; text-transform: uppercase; letter-spacing: -0.03em; }
.tpl-modern .cv-last { color: var(--gold); }
.tpl-modern .cv-title { margin: 0; font-size: calc(var(--bs) * 1.3); font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; opacity: .8; }
.tpl-modern .cv-contact { margin-top: 8px; }

.tpl-modern .cv-section-title { color: var(--accent); font-size: var(--bs); }
.tpl-modern .page-side .cv-section-title { font-size: calc(var(--bs) * 0.9); padding-bottom: 6px; border-bottom: 2px solid var(--gold); }
.tpl-modern .page-side [data-section="profil"] .cv-section-title { border-bottom: 0; padding-bottom: 0; font-size: calc(var(--bs) * 1.1); letter-spacing: -0.01em; }
.tpl-modern .page-side [data-section="profil"] .cv-section-title::before { content: "\\2726"; color: var(--gold); margin-right: 8px; }
.tpl-modern .cv-text { font-style: italic; color: #57534e; }

.tpl-modern .cv-edu .cv-dates { order: -1; color: var(--gold); font-weight: 900; text-transform: uppercase; font-size: calc(var(--bs) * 0.72); }
.tpl-modern .cv-edu .cv-role { color: #292524; font-size: calc(var(--bs) * 0.9); line-height: 1.2; }
.tpl-modern .cv-edu .cv-org { color: #a8a29e; font-style: italic; font-weight: 500; font-size: calc(var(--bs) * 0.72); }

.tpl-modern .cv-langs li { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 6px;
  padding: 6px 10px; background: #fff; border: 1px solid #f5f5f4; border-radius: 8px; box-shadow: 0 1px 2px rgba(0,0,0,.05);
  font-size: calc(var(--bs) * 0.75); text-transform: uppercase; }
.tpl-modern .cv-lang-level { margin-left: auto; color: #a8a29e; font-weight: 700; font-size: calc(var(--bs) * 0.62); }
.tpl-modern .cv-lang-level::before { content: none; }
.tpl-modern .cv-langs li::after { content: ""; width: 8px; height: 8px; flex: none; border-radius: 50%; background: var(--gold); }

.tpl-modern .cv-list-competences li { padding: 4px 10px; border-radius: 8px; background: #f5f5f4; color: #57534e; font-weight: 900;
  text-transform: uppercase; letter-spacing: 0.05em; font-size: calc(var(--bs) * 0.68); }
.tpl-modern .cv-list-qualites li { padding: 4px 8px; background: #fff; border: 1px solid #f5f5f4; border-radius: 4px; color: #78716c;
  font-weight: 700; font-size: calc(var(--bs) * 0.65); }
.tpl-modern .cv-list-interets li { color: #a8a29e; font-style: italic; font-size: calc(var(--bs) * 0.65); }
.tpl-modern .cv-list-interets li::before { content: "#"; }
.tpl-modern .cv-list-outils li { padding: 4px 12px; background: #1c1917; color: #fff; border-radius: 4px; font-weight: 900;
  text-transform: uppercase; letter-spacing: -0.02em; font-size: calc(var(--bs) * 0.6); }

.tpl-modern .page-main [data-section="experience"]:is([data-kind="item"], [data-kind="bullet"]) {
  position: relative; margin-left: 8px; padding-left: 30px; border-left: 2px solid color-mix(in srgb, var(--accent) 10%, #fff); }
.tpl-modern .page-main [data-section="experience"][data-kind="item"] { padding-top: 22px; }
.tpl-modern .page-main [data-section="experience"][data-kind="item"]::before { content: ""; position: absolute; left: -9px; top: 24px;
  width: 16px; height: 16px; border-radius: 50%; background: var(--gold); border: 3px solid #fff; box-shadow: 0 2px 4px rgba(0,0,0,.15); }
.tpl-modern .cv-item .cv-role { color: var(--accent); font-size: calc(var(--bs) * 1.1); line-height: 1.2; }
.tpl-modern .cv-item .cv-dates { padding: 2px 8px; border-radius: 999px; color: var(--gold); background: color-mix(in srgb, var(--gold) 8%, #fff);
  font-weight: 900; text-transform: uppercase; letter-spacing: 0.08em; font-size: calc(var(--bs) * 0.62); }
.tpl-modern .cv-item .cv-org { margin-top: 2px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.08em; opacity: .4;
  font-size: calc(var(--bs) * 0.75); }

.tpl-modern .cv-foot { background: var(--accent); color: #fff; }
.tpl-modern .cv-foot-page { opacity: .6; font-weight: 700; }
.tpl-modern .cv-cont { border-top: 12px solid var(--accent); border-bottom: 1px solid color-mix(in srgb, var(--accent) 8%, #fff); color: var(--accent); }
.tpl-modern .cv-cont-page { opacity: .3; font-size: 10px; }
`,
}
