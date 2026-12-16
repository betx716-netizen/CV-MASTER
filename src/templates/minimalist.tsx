import { SANS } from './fonts'
import { Continuation, Footer, makeHeader } from './parts'
import type { TemplateDef } from './types'

/** Magic CV « Minimaliste » : une colonne aérée, nom en léger, titres discrets en petites capitales espacées. */
export const minimalist: TemplateDef = {
  meta: {
    id: 'minimalist', name: 'Minimaliste', columns: 1, hasPhoto: true, atsSafe: true,
    preview: { band: 'none', side: null, photo: 'round', footer: false },
  },
  layout: 'single',
  headerIn: 'band',
  main: ['profil', 'experience', 'formation', 'competences', 'outils', 'qualites', 'langues', 'interets'],
  side: [],
  Header: makeHeader({ photo: 'before', contacts: 'aside' }),
  Continuation,
  Footer,
  css: `
.tpl-minimalist { font-family: ${SANS}; color: #292524; --page-pad: 44px 64px; }
.tpl-minimalist .cv-header { display: flex; align-items: center; gap: 24px; min-height: 192px; padding: 24px 64px;
  border-bottom: 1px solid #f5f5f4; background: color-mix(in srgb, #fafaf9 20%, #fff); }
.tpl-minimalist .cv-photo { width: 96px; height: 96px; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 6px 14px rgba(0,0,0,.12); flex: none; }
.tpl-minimalist .cv-head-text { flex: 1; min-width: 0; }
.tpl-minimalist .cv-name { color: var(--accent); font-size: calc(var(--bs) * 3); font-weight: 300; letter-spacing: -0.04em; line-height: 1; margin-bottom: 4px; }
.tpl-minimalist .cv-title { color: var(--accent); opacity: .45; font-size: calc(var(--bs) * 1.5); font-weight: 500; text-transform: uppercase; letter-spacing: -0.01em; }
.tpl-minimalist .cv-contact { display: block; margin: 0; text-align: right; color: #a8a29e; font-weight: 900; text-transform: uppercase;
  letter-spacing: 0.08em; font-size: calc(var(--bs) * 0.7); }
.tpl-minimalist .cv-contact li { padding: 2px 0; }
.tpl-minimalist .cv-contact li::before { content: none; }

.tpl-minimalist .cv-block[data-kind="title"] { padding-top: 34px; padding-bottom: 14px; }
.tpl-minimalist .cv-section-title { color: #b8b5b2; font-size: calc(var(--bs) * 0.7); letter-spacing: 0.1em; }
.tpl-minimalist .cv-text { color: #78716c; font-style: italic; border-left: 2px solid var(--accent); padding-left: 16px; }

.tpl-minimalist [data-section="experience"][data-kind="item"] { padding-top: 30px; }
.tpl-minimalist .cv-item .cv-role { color: #292524; font-size: calc(var(--bs) * 1.25); line-height: 1.1; }
.tpl-minimalist .cv-item .cv-dates { color: #c4c0bc; font-weight: 900; text-transform: uppercase; letter-spacing: 0.1em; font-size: calc(var(--bs) * 0.7); }
.tpl-minimalist .cv-item .cv-org { margin: 6px 0 6px; color: var(--accent); opacity: .5; font-weight: 900; text-transform: uppercase;
  letter-spacing: 0.1em; font-size: calc(var(--bs) * 0.8); }
.tpl-minimalist .cv-bullets { color: #78716c; font-size: calc(var(--bs) * 0.9); }

.tpl-minimalist .cv-edu { display: block; }
.tpl-minimalist .cv-edu .cv-role { display: block; color: #44403c; font-size: var(--bs); }
.tpl-minimalist .cv-edu .cv-org, .tpl-minimalist .cv-edu .cv-dates { display: inline; color: #a8a29e; font-weight: 900; text-transform: uppercase; font-size: calc(var(--bs) * 0.65); }
.tpl-minimalist .cv-edu .cv-org + .cv-dates::before { content: " \\2014  "; white-space: pre; }

.tpl-minimalist .cv-list-competences li, .tpl-minimalist .cv-list-qualites li { padding: 4px 0; border-bottom: 1px solid #e7e5e4; color: #78716c;
  font-weight: 700; text-transform: uppercase; letter-spacing: -0.01em; font-size: calc(var(--bs) * 0.75); }
.tpl-minimalist .cv-tags { column-gap: 14px; }
.tpl-minimalist .cv-list-qualites li { color: #a8a29e; font-size: calc(var(--bs) * 0.7); }
.tpl-minimalist .cv-list-interets li { color: #b8b5b2; font-style: italic; font-weight: 500; font-size: calc(var(--bs) * 0.75); }
.tpl-minimalist .cv-list-outils li { padding: 4px 12px; background: #fafaf9; border: 1px solid #f5f5f4; border-radius: 4px; color: #a8a29e;
  font-weight: 900; box-shadow: 0 1px 2px rgba(0,0,0,.05); font-size: calc(var(--bs) * 0.8); }
.tpl-minimalist .cv-langs { display: flex; flex-wrap: wrap; gap: 8px; }
.tpl-minimalist .cv-langs li { padding: 4px 8px; background: #fafaf9; border: 1px solid #f5f5f4; border-radius: 4px; color: #78716c;
  font-weight: 900; text-transform: uppercase; font-size: calc(var(--bs) * 0.7); }
.tpl-minimalist .cv-lang-level { font-weight: 500; text-transform: none; }

.tpl-minimalist .cv-foot { min-height: 48px; padding: 0 64px; background: color-mix(in srgb, #fafaf9 50%, #fff); color: #c4c0bc; font-weight: 900;
  letter-spacing: 0.1em; font-size: calc(var(--bs) * 0.6); }
.tpl-minimalist .cv-cont { justify-content: center; min-height: 80px; border-bottom: 1px solid #fafaf9; color: #d6d3d1;
  letter-spacing: 0.1em; font-size: calc(var(--bs) * 0.7); gap: 0; }
.tpl-minimalist .cv-cont-page::before { content: " \\2014  "; white-space: pre; }
`,
}
