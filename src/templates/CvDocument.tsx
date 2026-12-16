import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { CV, Identity } from '../domain/cv'
import { cleanText } from '../domain/sanitize'
import { fitScale, paginate, type Block } from '../render/paginate'
import { SECTION_TITLES, type SectionId, type TitledSection } from './ats'
import { getTemplate } from './index'
import { Photo } from './parts'
import type { SectionKey, TemplateDef } from './types'
import './print.css'

/** Mesure injectable : jsdom n'a pas de mise en page, les tests unitaires fournissent la leur. */
export type Measurer = {
  blockHeight: (el: HTMLElement) => number
  /** Hauteur utile de la colonne principale d'une page. */
  pageHeight: (main: HTMLElement) => number
}

export const domMeasurer: Measurer = {
  blockHeight: (el) => el.getBoundingClientRect().height,
  pageHeight: (main) => {
    const style = getComputedStyle(main)
    return main.clientHeight - parseFloat(style.paddingTop || '0') - parseFloat(style.paddingBottom || '0')
  },
}

type BlockKind = 'header' | 'title' | 'item' | 'bullet' | 'text' | 'list'
/** keepWithNext : jamais seul en bas de page (titre, en-tête d'expérience suivi de ses puces). */
type CvBlock = { id: string; section: SectionId; kind: BlockKind; content: ReactNode; keepWithNext?: boolean }

type Layout = { pages: string[][]; sidePages: string[][]; scale: number }

function clean(cv: CV): CV {
  const c = cleanText
  const id = cv.identity
  return {
    ...cv,
    identity: {
      firstName: c(id.firstName),
      lastName: c(id.lastName),
      title: c(id.title),
      phone: c(id.phone),
      email: c(id.email),
      city: c(id.city),
      photo: id.photo ? id.photo : null,
      website: c(id.website),
    },
    profile: c(cv.profile),
    experiences: cv.experiences.map((e) => ({
      ...e,
      role: c(e.role),
      company: c(e.company),
      city: c(e.city),
      start: c(e.start),
      end: e.end === null ? null : c(e.end),
      bullets: e.bullets.map(c).filter(Boolean),
    })),
    education: cv.education.map((e) => ({ ...e, degree: c(e.degree), school: c(e.school), year: c(e.year) })),
    skills: cv.skills.map(c).filter(Boolean),
    itTools: cv.itTools.map(c).filter(Boolean),
    softSkills: cv.softSkills.map(c).filter(Boolean),
    languages: cv.languages.map((l) => ({ name: c(l.name), level: c(l.level) })).filter((l) => l.name),
    interests: cv.interests.map(c).filter(Boolean),
  }
}

function dates(start: string, end: string | null): string {
  const to = end === null ? "Aujourd'hui" : end
  if (!start) return to
  return to ? `${start} – ${to}` : start
}

function title(section: TitledSection): CvBlock {
  return {
    id: `${section}-titre`,
    section,
    kind: 'title',
    content: <h2 className="cv-section-title">{SECTION_TITLES[section]}</h2>,
  }
}

/** Niveau de langue indicatif pour la jauge décorative (comme Magic CV). */
export function languageLevel(level: string): number {
  const l = level.toLocaleLowerCase('fr-FR')
  if (/(natif|native|maternelle|bilingue|expert)/.test(l)) return 100
  if (/(courant|avanc|c1|c2|fluent)/.test(l)) return 80
  if (/(interm|b1|b2)/.test(l)) return 60
  return 40
}

function chunk<T>(list: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size))
  return out
}

const LIST_KEYS = { competences: 'skills', outils: 'itTools', qualites: 'softSkills', interets: 'interests' } as const
/** Taille des groupes de liste : petits en colonne latérale, plus grands en colonne principale (nombre pair pour les grilles à 2 colonnes). */
const SIDE_CHUNK = 6
const MAIN_CHUNK = 12

/**
 * Blocs d'une rubrique. Les listes sont découpées en groupes pour continuer
 * sur la page suivante au lieu d'être coupées.
 */
function sectionBlocks(cv: CV, key: SectionKey, inSide: boolean): CvBlock[] {
  const out: CvBlock[] = []
  if (key === 'profil') {
    if (cv.profile) out.push(title('profil'), { id: 'profil', section: 'profil', kind: 'text', content: <p className="cv-text">{cv.profile}</p> })
    return out
  }
  if (key === 'experience') {
    if (cv.experiences.length === 0) return out
    out.push(title('experience'))
    cv.experiences.forEach((e, i) => {
      const org = [e.company, e.city].filter(Boolean).join(', ')
      out.push({
        id: `experience-${i}`,
        section: 'experience',
        kind: 'item',
        keepWithNext: e.bullets.length > 0,
        content: (
          <div className="cv-item">
            <div className="cv-item-head">
              <span className="cv-role">{e.role}</span>
              <span className="cv-dates">{dates(e.start, e.end)}</span>
            </div>
            {org && <span className="cv-org">{org}</span>}
          </div>
        ),
      })
      // Une puce par bloc : une expérience très longue continue sur la page suivante au lieu d'être coupée.
      e.bullets.forEach((b, j) =>
        out.push({
          id: `experience-${i}-${j}`,
          section: 'experience',
          kind: 'bullet',
          content: (
            <ul className="cv-bullets">
              <li>{b}</li>
            </ul>
          ),
        }),
      )
    })
    return out
  }
  if (key === 'formation') {
    if (cv.education.length === 0) return out
    out.push(title('formation'))
    cv.education.forEach((e, i) =>
      out.push({
        id: `formation-${i}`,
        section: 'formation',
        kind: 'item',
        content: (
          <div className="cv-edu">
            <span className="cv-role">{e.degree}</span>
            {e.school && <span className="cv-org">{e.school}</span>}
            {e.year && <span className="cv-dates">{e.year}</span>}
          </div>
        ),
      }),
    )
    return out
  }
  if (key === 'langues') {
    if (cv.languages.length === 0) return out
    out.push(title('langues'))
    const groups = chunk(cv.languages, inSide ? 4 : 8)
    groups.forEach((g, gi) =>
      out.push({
        id: `langues-${gi}`,
        section: 'langues',
        kind: 'list',
        content: (
          <ul className="cv-langs">
            {g.map((l, i) => (
              <li key={i}>
                <span className="cv-lang-name">{l.name}</span>
                {l.level && <span className="cv-lang-level">{l.level}</span>}
                <span className="cv-lang-bar" aria-hidden="true" style={{ '--lvl': `${languageLevel(l.level)}%` } as CSSProperties} />
              </li>
            ))}
          </ul>
        ),
      }),
    )
    return out
  }
  const items = cv[LIST_KEYS[key]]
  if (items.length === 0) return out
  out.push(title(key))
  const size = inSide ? SIDE_CHUNK : MAIN_CHUNK
  const groups = chunk(items, size)
  groups.forEach((g, gi) =>
    out.push({
      id: `${key}-${gi}`,
      section: key,
      kind: 'list',
      content: (
        <ul className={`cv-tags cv-list-${key}`}>
          {g.map((s, i) => (
            // --rank : longueur de la jauge décorative (Direction, Technique), décroissante comme Magic CV.
            <li key={i} style={{ '--rank': `${Math.max(50, 95 - (gi * size + i) * 5)}%` } as CSSProperties}>
              {s}
            </li>
          ))}
        </ul>
      ),
    }),
  )
  return out
}

/** Blocs de la colonne principale et de la colonne latérale, toutes deux paginées. */
function buildBlocks(cv: CV, def: TemplateDef): { main: CvBlock[]; side: CvBlock[] } {
  const identity: Identity = cv.identity
  const withSidebar = def.layout !== 'single'
  const main = def.main.flatMap((k) => sectionBlocks(cv, k, false))
  if (!withSidebar) return { main: [...main, ...def.side.flatMap((k) => sectionBlocks(cv, k, false))], side: [] }
  const side: CvBlock[] = []
  if (def.headerIn === 'side') {
    const { Header } = def
    side.push({ id: 'identite', section: 'identite', kind: 'header', content: <Header identity={identity} /> })
  } else if (def.photoInSidebar && identity.photo) {
    side.push({ id: 'photo', section: 'identite', kind: 'header', content: <Photo identity={identity} /> })
  }
  side.push(...def.side.flatMap((k) => sectionBlocks(cv, k, true)))
  return { main, side }
}

function BlockView({ block }: { block: CvBlock }) {
  return (
    <div className="cv-block" data-block-id={block.id} data-section={block.section} data-kind={block.kind}>
      {block.content}
    </div>
  )
}

type PageProps = {
  def: TemplateDef
  cv: CV
  page: number
  total: number
  main: CvBlock[]
  side: CvBlock[] | null
  scale?: number
}

function Page({ def, cv, page, total, main, side, scale = 1 }: PageProps) {
  const style = { '--accent': cv.accentColor, '--font-scale': cv.fontScale } as CSSProperties
  const innerStyle: CSSProperties | undefined =
    scale < 1 ? { transform: `scale(${scale})`, transformOrigin: 'top left', width: `${100 / scale}%` } : undefined
  const { Header, Continuation, Footer } = def
  const first = page === 1
  const sideEl = side && (
    <aside className="page-side">
      {side.map((b) => (
        <BlockView key={b.id} block={b} />
      ))}
    </aside>
  )
  return (
    <section
      className={`a4-page paper-${cv.paperSize.toLowerCase()} tpl-${def.meta.id}`}
      data-layout={def.layout}
      data-paper={cv.paperSize}
      data-first={first ? 'true' : 'false'}
      style={style}
    >
      {first && def.headerIn === 'band' ? (
        <div className="page-head" data-section="identite">
          <Header identity={cv.identity} />
        </div>
      ) : (
        <div className="page-head">{!first && <Continuation identity={cv.identity} page={page} total={total} />}</div>
      )}
      {def.layout === 'sidebar-left' && sideEl}
      <div className="page-main">
        <div className="page-main-inner" style={innerStyle}>
          {main.map((b) => (
            <BlockView key={b.id} block={b} />
          ))}
        </div>
      </div>
      {def.layout === 'sidebar-right' && sideEl}
      <div className="page-foot">
        <Footer identity={cv.identity} page={page} total={total} />
      </div>
    </section>
  )
}

type Props = {
  cv: CV
  /** Réduit légèrement (jusqu'à 85 %) pour tenir sur une page quand c'est possible. */
  fitOnePage?: boolean
  measure?: Measurer
}

/** Rendu A4 du CV : mesure les blocs dans un conteneur caché, pagine, rend des pages `.a4-page`. */
export function CvDocument({ cv: rawCv, fitOnePage = false, measure = domMeasurer }: Props) {
  const def = getTemplate(rawCv.templateId)
  const cv = useMemo(() => clean(rawCv), [rawCv])
  const blocks = useMemo(() => buildBlocks(cv, def), [cv, def])
  const measureRef = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState<Layout | null>(null)

  useLayoutEffect(() => {
    let alive = true
    const run = () => {
      const root = measureRef.current
      if (!alive || !root) return
      const usable = (col: HTMLElement | null) => {
        if (!col) return Infinity
        const measured = measure.pageHeight(col)
        // Sans mise en page (0), tout tient sur une page. Marge d'un pixel contre les arrondis.
        return measured > 0 ? measured - 1 : Infinity
      }
      const measureColumn = (col: HTMLElement | null, list: CvBlock[]) => {
        if (!col) return [] as Block[]
        const els = new Map<string, HTMLElement>()
        col.querySelectorAll<HTMLElement>('[data-block-id]').forEach((el) => els.set(el.dataset.blockId!, el))
        return list.map((b) => ({
          id: b.id,
          sectionId: b.section,
          isSectionTitle: b.kind === 'title' || b.keepWithNext === true,
          height: measure.blockHeight(els.get(b.id)!),
        }))
      }
      // Page 1 (avec le grand en-tête) et page suivante (petit bandeau) : hauteurs utiles différentes.
      const [p1, pn] = root.querySelectorAll<HTMLElement>(':scope > .a4-page')
      const main = measureColumn(p1.querySelector('.page-main'), blocks.main)
      const side = measureColumn(p1.querySelector('.page-side'), blocks.side)
      const mainH = [usable(p1.querySelector('.page-main')), usable(pn.querySelector('.page-main'))]
      const sideH = [usable(p1.querySelector('.page-side')), usable(pn.querySelector('.page-side'))]
      const ids = (pages: Block[][]) => pages.map((p) => p.map((b) => b.id))
      const sidePages = ids(paginate(side, (i) => sideH[i === 0 ? 0 : 1]))
      const scale = fitOnePage && sidePages.length <= 1 ? fitScale(main, mainH[0]) : null
      const next: Layout =
        scale !== null && scale < 1
          ? { pages: [main.map((b) => b.id)], sidePages, scale }
          : { pages: ids(paginate(main, (i) => mainH[i === 0 ? 0 : 1])), sidePages, scale: 1 }
      setLayout(next)
    }
    run()
    // Les polices peuvent arriver après le premier rendu et changer les hauteurs.
    document.fonts?.ready.then(run)
    return () => {
      alive = false
    }
  }, [blocks, fitOnePage, measure])

  const byId = new Map([...blocks.main, ...blocks.side].map((b) => [b.id, b]))
  const pick = (ids: string[] = []) => ids.map((id) => byId.get(id)).filter((b): b is CvBlock => b !== undefined)
  const pageCount = layout ? Math.max(layout.pages.length, layout.sidePages.length, 1) : 0
  const withSide = def.layout !== 'single'
  return (
    <div className="cv-document">
      <style>{def.css}</style>
      <div className="cv-measure" data-measure aria-hidden="true" ref={measureRef}>
        <Page def={def} cv={cv} page={1} total={1} main={blocks.main} side={withSide ? blocks.side : null} />
        <Page def={def} cv={cv} page={2} total={2} main={[]} side={withSide ? [] : null} />
      </div>
      {layout &&
        Array.from({ length: pageCount }, (_, i) => (
          <Page
            key={i}
            def={def}
            cv={cv}
            page={i + 1}
            total={pageCount}
            main={pick(layout.pages[i])}
            side={withSide ? pick(layout.sidePages[i]) : null}
            scale={layout.scale}
          />
        ))}
    </div>
  )
}

/**
 * Page 1 seule, rendue statiquement (sans mesure ni pagination) : pour les vignettes du sélecteur de modèles.
 * Le contenu qui dépasse est simplement coupé (overflow caché par la page).
 */
export function CvFirstPage({ cv: rawCv }: { cv: CV }) {
  const def = getTemplate(rawCv.templateId)
  const cv = useMemo(() => clean(rawCv), [rawCv])
  const blocks = useMemo(() => buildBlocks(cv, def), [cv, def])
  const withSide = def.layout !== 'single'
  return (
    <div className="cv-document">
      <style>{def.css}</style>
      <Page def={def} cv={cv} page={1} total={1} main={blocks.main} side={withSide ? blocks.side : null} />
    </div>
  )
}
