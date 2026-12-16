import { MONO } from './fonts'
import { Continuation, Footer, makeHeader } from './parts'
import type { TemplateDef } from './types'

/** Magic CV « Technique » : police à chasse fixe, colonne gauche sombre (photo, nom, contact, jauges), cartes de formation. */
export const technical: TemplateDef = {
  meta: {
    id: 'technical', name: 'Technique', columns: 2, hasPhoto: true, atsSafe: false,
    preview: { band: 'none', side: 'left', sideDark: true, photo: 'square', footer: true },
  },
  layout: 'sidebar-left',
  headerIn: 'side',
  main: ['profil', 'experience', 'formation'],
  side: ['competences', 'langues', 'outils', 'qualites', 'interets'],
  movable: ['competences', 'outils', 'qualites', 'langues', 'interets'],
  Header: makeHeader({ photo: 'before', contacts: 'below', website: true }),
  Continuation,
  Footer,
  css: `
.tpl-technical { font-family: ${MONO}; color: #0f172a; --side-w: 35%; --side-bg: #0f172a; --side-pad: 32px 32px; --page-pad: 40px 40px;
  --main-bg: color-mix(in srgb, #f8fafc 30%, #fff); }
.tpl-technical .page-side { color: #fff; }
.tpl-technical .page-side .cv-header { display: flex; flex-direction: column; align-items: center; text-align: center; }
.tpl-technical .cv-photo { width: 160px; height: 160px; margin-bottom: 24px; border-radius: 16px; border: 4px solid #334155; background: #1e293b; }
.tpl-technical .cv-head-text { width: 100%; }
.tpl-technical .cv-name { font-size: calc(var(--bs) * 2.2); font-weight: 900; text-transform: uppercase; letter-spacing: -0.04em; line-height: 1.1; margin-bottom: 4px; }
.tpl-technical .cv-first, .tpl-technical .cv-last { display: block; }
.tpl-technical .cv-title { width: 100%; padding-top: 8px; border-top: 1px solid #1e293b; color: #94a3b8; font-weight: 700; text-transform: uppercase;
  letter-spacing: 0.1em; font-size: calc(var(--bs) * 0.7); }
.tpl-technical .page-side .cv-contact { margin-top: 28px; padding-top: 30px; text-align: left; opacity: .8; font-size: calc(var(--bs) * 0.65); --ico: var(--gold); position: relative; }
.tpl-technical .page-side .cv-contact::before { content: "ROOT@CONTACT"; position: absolute; top: 0; left: 0; right: 0; padding-bottom: 6px;
  border-bottom: 1px solid rgba(255,255,255,.1); color: var(--gold); font-weight: 900; letter-spacing: 0.1em; font-size: calc(var(--bs) * 0.6); }
.tpl-technical .page-side .cv-contact li { padding: 4px 0; }

.tpl-technical .page-side .cv-section-title { color: var(--gold); font-size: calc(var(--bs) * 0.6); letter-spacing: 0.1em; padding-bottom: 8px;
  border-bottom: 1px solid rgba(255,255,255,.1); }
.tpl-technical .page-main .cv-section-title { display: flex; align-items: center; gap: 12px; font-size: calc(var(--bs) * 1.4); letter-spacing: -0.04em; }
.tpl-technical .page-main .cv-section-title::before { content: ""; width: 32px; height: 4px; background: var(--accent); flex: none; }
.tpl-technical .page-main [data-section="profil"] .cv-section-title { display: inline-block; padding: 4px 12px; background: #0f172a; color: #fff;
  font-size: calc(var(--bs) * 0.6); letter-spacing: 0.1em; }
.tpl-technical .page-main [data-section="profil"] .cv-section-title::before { content: "SYSTEM_LOG: "; width: auto; height: auto; background: none; }
.tpl-technical .cv-text { color: #475569; font-size: var(--bs); font-weight: 500; font-style: italic; }

.tpl-technical .cv-list-competences { display: block; }
.tpl-technical .cv-list-competences li { padding: 5px 0; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; font-size: calc(var(--bs) * 0.6); }
.tpl-technical .cv-list-competences li::after { content: ""; display: block; height: 4px; margin-top: 5px; border-radius: 999px;
  background: linear-gradient(90deg, #334155, var(--gold) var(--rank), rgba(255,255,255,.05) var(--rank)); }
.tpl-technical .cv-langs { display: flex; flex-wrap: wrap; gap: 8px; }
.tpl-technical .cv-langs li { padding: 4px 8px; border-radius: 4px; background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.1);
  font-weight: 900; text-transform: uppercase; font-size: calc(var(--bs) * 0.6); }
.tpl-technical .cv-lang-level { font-weight: 400; text-transform: none; opacity: .7; }
.tpl-technical .cv-list-outils li { padding: 6px 12px; border-radius: 10px; background: #fff; color: #334155; border: 2px solid #f1f5f9; font-weight: 900;
  font-size: calc(var(--bs) * 0.7); }
.tpl-technical .cv-list-qualites li { font-weight: 700; text-decoration: underline; text-decoration-color: #64748b; text-underline-offset: 4px; font-size: calc(var(--bs) * 0.75); }
.tpl-technical .cv-list-interets li { color: #94a3b8; font-style: italic; font-weight: 500; font-size: calc(var(--bs) * 0.75); }

.tpl-technical .page-main [data-section="experience"]:is([data-kind="item"], [data-kind="bullet"]) {
  position: relative; margin-left: 4px; padding-left: 24px; border-left: 2px solid color-mix(in srgb, var(--accent) 12%, #fff); }
.tpl-technical .page-main [data-section="experience"][data-kind="item"] { padding-top: 24px; }
.tpl-technical .page-main [data-section="experience"][data-kind="item"]::before { content: ""; position: absolute; left: -5px; top: 30px;
  width: 8px; height: 8px; border-radius: 50%; background: var(--accent); }
.tpl-technical .cv-item .cv-role { color: #1e293b; font-weight: 900; font-size: calc(var(--bs) * 1.15); line-height: 1.1; }
.tpl-technical .cv-item .cv-dates { padding: 4px 8px; border-radius: 4px; background: #f1f5f9; font-weight: 900; font-size: 10px; }
.tpl-technical .cv-item .cv-org { margin: 4px 0 8px; color: var(--gold); font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; font-size: 10px; }
.tpl-technical [data-section="experience"][data-kind="bullet"] .cv-bullets { margin: 0; padding: 2px 16px 2px 30px; background: #f8fafc;
  border-left: 1px solid #f1f5f9; border-right: 1px solid #f1f5f9; color: #64748b; font-size: calc(var(--bs) * 0.85); }

.tpl-technical [data-section="formation"][data-kind="item"] { padding-top: 12px; }
.tpl-technical .cv-edu { padding: 14px 16px; background: #fff; border: 1px solid #f1f5f9; border-radius: 16px; box-shadow: 0 1px 2px rgba(0,0,0,.05); gap: 2px; }
.tpl-technical .cv-edu .cv-dates { order: -1; color: #94a3b8; font-weight: 900; font-size: calc(var(--bs) * 0.6); }
.tpl-technical .cv-edu .cv-role { color: #1e293b; font-weight: 900; text-transform: uppercase; font-size: var(--bs); }
.tpl-technical .cv-edu .cv-org { color: #94a3b8; font-weight: 700; text-transform: uppercase; font-size: calc(var(--bs) * 0.6); }

.tpl-technical .cv-foot { min-height: 32px; padding: 0 32px; background: #0f172a; color: rgba(255,255,255,.5); font-weight: 700;
  letter-spacing: 0.1em; font-size: calc(var(--bs) * 0.5); }
.tpl-technical .cv-cont { min-height: 64px; background: #0f172a; color: rgba(255,255,255,.4); font-size: calc(var(--bs) * 0.6); }
.tpl-technical .cv-cont-name { color: var(--accent); font-size: var(--bs); opacity: 1; filter: brightness(1.6); }
.tpl-technical .cv-cont { flex-direction: row-reverse; }
`,
}
