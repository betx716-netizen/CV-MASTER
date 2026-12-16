import { SANS } from './fonts'
import { Continuation, Footer, makeHeader } from './parts'
import type { TemplateDef } from './types'

/** Magic CV « Compact » : en-tête serré souligné de couleur, photo carrée arrondie, site web encadré, texte dense. */
export const compact: TemplateDef = {
  meta: {
    id: 'compact', name: 'Compact', columns: 1, hasPhoto: true, atsSafe: true,
    preview: { band: 'none', side: null, photo: 'square', footer: true },
  },
  layout: 'single',
  headerIn: 'band',
  main: ['profil', 'experience', 'formation', 'competences', 'outils', 'qualites', 'langues', 'interets'],
  side: [],
  Header: makeHeader({ photo: 'before', contacts: 'below', webBox: true }),
  Continuation,
  Footer,
  css: `
.tpl-compact { font-family: ${SANS}; color: #171717; --page-pad: 28px 32px; }
.tpl-compact .cv-header { display: flex; align-items: center; gap: 24px; padding: 32px; border-bottom: 2px solid var(--accent); }
.tpl-compact .cv-photo { width: 96px; height: 96px; border-radius: 16px; border: 2px solid #fff; box-shadow: 0 10px 15px rgba(0,0,0,.12); flex: none; }
.tpl-compact .cv-head-text { flex: 1; min-width: 0; }
.tpl-compact .cv-name { color: var(--accent); font-size: calc(var(--bs) * 2); font-weight: 900; text-transform: uppercase; letter-spacing: -0.04em; line-height: 1; }
.tpl-compact .cv-title { margin-top: 4px; color: #737373; font-size: var(--bs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; }
.tpl-compact .cv-contact { margin-top: 12px; column-gap: 16px; color: #a3a3a3; font-weight: 900; text-transform: uppercase; font-size: calc(var(--bs) * 0.6); }
.tpl-compact .cv-webbox { flex: none; max-width: 32%; text-align: right; font-weight: 900; color: var(--accent); font-size: calc(var(--bs) * 0.75); overflow-wrap: anywhere; }
.tpl-compact .cv-webbox::before { content: "Site web"; display: block; margin-bottom: 8px; color: #d4d4d4; text-transform: uppercase; letter-spacing: 0.1em; font-size: calc(var(--bs) * 0.6); }
.tpl-compact .cv-webbox { padding: 0; }

.tpl-compact .cv-block[data-kind="title"] { padding-top: 24px; padding-bottom: 10px; }
.tpl-compact .cv-section-title { color: #c4c4c4; font-size: calc(var(--bs) * 0.6); letter-spacing: 0.1em; }
.tpl-compact .cv-text { color: #525252; font-weight: 500; font-style: italic; line-height: 1.35; }

.tpl-compact [data-section="experience"][data-kind="item"] { padding-top: 18px; }
.tpl-compact .cv-item .cv-role { color: #262626; font-weight: 900; font-size: var(--bs); line-height: 1.2; }
.tpl-compact .cv-item .cv-dates { padding: 2px 8px; border-radius: 4px; background: #fafafa; color: #a3a3a3; font-weight: 900; font-size: calc(var(--bs) * 0.6); }
.tpl-compact .cv-item .cv-org { margin: 2px 0 4px; color: var(--accent); font-weight: 900; text-transform: uppercase; letter-spacing: 0.1em; font-size: calc(var(--bs) * 0.6); }
.tpl-compact .cv-bullets { color: #737373; font-size: calc(var(--bs) * 0.8); }

.tpl-compact [data-section="formation"][data-kind="item"] { padding-top: 10px; }
.tpl-compact .cv-edu { display: block; }
.tpl-compact .cv-edu .cv-role { display: block; color: #262626; font-weight: 900; text-transform: uppercase; font-size: calc(var(--bs) * 0.8); line-height: 1.2; }
.tpl-compact .cv-edu .cv-org, .tpl-compact .cv-edu .cv-dates { display: inline; color: #a3a3a3; font-weight: 700; text-transform: uppercase; font-size: calc(var(--bs) * 0.6); }
.tpl-compact .cv-edu .cv-org + .cv-dates::before { content: " "; }

.tpl-compact .cv-list-competences { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 24px; }
.tpl-compact .cv-list-competences li { display: flex; align-items: center; gap: 8px; padding-bottom: 4px; border-bottom: 1px solid #f5f5f5; color: #737373;
  font-weight: 900; text-transform: uppercase; font-size: calc(var(--bs) * 0.6); }
.tpl-compact .cv-list-competences li::before, .tpl-compact .cv-list-outils li::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--accent); flex: none; }
.tpl-compact .cv-list-outils { gap: 8px 24px; }
.tpl-compact .cv-list-outils li { display: flex; align-items: center; gap: 8px; color: #525252; font-weight: 700; text-transform: uppercase; font-size: calc(var(--bs) * 0.7); }
.tpl-compact .cv-list-qualites li { padding: 4px 8px; background: #fafafa; border: 1px dashed #e5e5e5; border-radius: 4px; color: #a3a3a3; font-weight: 700;
  text-transform: uppercase; font-size: calc(var(--bs) * 0.6); }
.tpl-compact .cv-list-interets li { padding: 4px 8px; color: #a3a3a3; font-style: italic; font-size: calc(var(--bs) * 0.65); }
.tpl-compact .cv-langs { display: flex; flex-wrap: wrap; gap: 6px 24px; }
.tpl-compact .cv-langs li { color: #525252; font-weight: 900; text-transform: uppercase; font-size: calc(var(--bs) * 0.65); }
.tpl-compact .cv-lang-level { font-weight: 500; text-transform: none; color: #a3a3a3; }

.tpl-compact .cv-foot { justify-content: flex-end; min-height: 16px; padding: 0 16px; background: var(--accent); color: #fff; font-weight: 900; font-style: italic;
  letter-spacing: -0.02em; font-size: calc(var(--bs) * 0.45); text-transform: none; }
.tpl-compact .cv-foot-label { display: none; }
.tpl-compact .cv-cont { min-height: 40px; padding: 0 32px; border-bottom: 2px solid var(--accent); color: var(--accent); font-size: calc(var(--bs) * 0.7); }
`,
}
