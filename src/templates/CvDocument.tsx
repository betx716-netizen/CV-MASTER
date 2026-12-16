import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { CV, Identity } from '../domain/cv'
import { cleanText } from '../domain/sanitize'
import { chooseBalance, chooseFit, FIT_FACTORS, type BalanceSection, type Column } from '../render/balance'
import { fitScale, type Block } from '../render/paginate'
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

type Layout = { pages: string[][]; sidePages: string[][]; scale: number; assignment: Assignment; factor: number }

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

/** Colonne de chaque rubrique (placement choisi par l'équilibrage). */
export type Assignment = Partial<Record<SectionKey, Column>>

/** Ordre des rubriques dans chaque colonne : celles du modèle, puis les déplaçables venues de l'autre. */
function columnOrder(def: TemplateDef): Record<Column, SectionKey[]> {
  const movable = def.movable ?? []
  return {
    main: [...def.main, ...def.side.filter((k) => movable.includes(k))],
    side: [...def.side, ...def.main.filter((k) => movable.includes(k))],
  }
}

function homeOf(def: TemplateDef, key: SectionKey): Column {
  return def.main.includes(key) ? 'main' : 'side'
}

/** En-tête ou photo en tête de la colonne latérale de la page 1. */
function sideHead(cv: CV, def: TemplateDef): CvBlock[] {
  const identity: Identity = cv.identity
  if (def.headerIn === 'side') {
    const { Header } = def
    return [{ id: 'identite', section: 'identite', kind: 'header', content: <Header identity={identity} /> }]
  }
  if (def.photoInSidebar && identity.photo) return [{ id: 'photo', section: 'identite', kind: 'header', content: <Photo identity={identity} /> }]
  return []
}

/** Blocs de la colonne principale et de la colonne latérale (toutes deux paginées), selon le placement. */
function buildBlocks(cv: CV, def: TemplateDef, assignment: Assignment = {}): { main: CvBlock[]; side: CvBlock[] } {
  if (def.layout === 'single') return { main: [...def.main, ...def.side].flatMap((k) => sectionBlocks(cv, k, false)), side: [] }
  const order = columnOrder(def)
  const colOf = (k: SectionKey) => assignment[k] ?? homeOf(def, k)
  return {
    main: order.main.filter((k) => colOf(k) === 'main').flatMap((k) => sectionBlocks(cv, k, false)),
    side: [...sideHead(cv, def), ...order.side.filter((k) => colOf(k) === 'side').flatMap((k) => sectionBlocks(cv, k, true))],
  }
}

/** Contenu du conteneur de mesure : chaque rubrique dans chaque colonne où elle peut aller. */
function measureBlocks(cv: CV, def: TemplateDef): { main: CvBlock[]; side: CvBlock[] } {
  if (def.layout === 'single') return buildBlocks(cv, def)
  const order = columnOrder(def)
  return {
    main: order.main.flatMap((k) => sectionBlocks(cv, k, false)),
    side: [...sideHead(cv, def), ...order.side.flatMap((k) => sectionBlocks(cv, k, true))],
  }
}

function BlockView({ block, movable }: { block: CvBlock; movable?: boolean }) {
  return (
    <div className="cv-block" data-block-id={block.id} data-section={block.section} data-kind={block.kind} data-movable={movable ? 'true' : undefined}>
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
  /** Réduction automatique du texte (auto-ajustement), multipliée par la taille choisie. */
  factor?: number
}

function Page({ def, cv, page, total, main, side, scale = 1, factor = 1 }: PageProps) {
  const fontScale = factor === 1 ? cv.fontScale : Math.round(cv.fontScale * factor * 1000) / 1000
  const style = { '--accent': cv.accentColor, '--font-scale': fontScale } as CSSProperties
  const movable = new Set<string>(def.layout === 'single' ? [] : (def.movable ?? []))
  const innerStyle: CSSProperties | undefined =
    scale < 1 ? { transform: `scale(${scale})`, transformOrigin: 'top left', width: `${100 / scale}%` } : undefined
  const { Header, Continuation, Footer } = def
  const first = page === 1
  const sideEl = side && (
    <aside className="page-side">
      {side.map((b) => (
        <BlockView key={b.id} block={b} movable={movable.has(b.section)} />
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
            <BlockView key={b.id} block={b} movable={movable.has(b.section)} />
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
  /** Affiche la note « Texte ajusté à … » (éditeur ; jamais imprimée). */
  showFitNote?: boolean
}

/** Délai avant de recalculer la mise en page pendant la saisie (l'ancienne reste affichée). */
const RELAYOUT_DELAY_MS = 150

/** Rendu A4 du CV : mesure les blocs dans un conteneur caché, équilibre les colonnes, pagine, rend des pages `.a4-page`. */
export function CvDocument({ cv: rawCv, fitOnePage = false, measure = domMeasurer, showFitNote = false }: Props) {
  const def = getTemplate(rawCv.templateId)
  const cv = useMemo(() => clean(rawCv), [rawCv])
  const probe = useMemo(() => measureBlocks(cv, def), [cv, def])
  const measureRef = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState<Layout | null>(null)
  const hasLayout = useRef(false)
  /** Hauteurs mesurées par bloc, colonne, largeur et taille de texte : inutile de remesurer ce qui n'a pas changé. */
  const cache = useRef(new Map<string, number>())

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
      const measureColumn = (col: HTMLElement | null, list: CvBlock[], prefix: string) => {
        const out = new Map<string, Block>()
        if (!col) return out
        const width = col.clientWidth
        const els = new Map<string, HTMLElement>()
        col.querySelectorAll<HTMLElement>('[data-block-id]').forEach((el) => els.set(el.dataset.blockId!, el))
        for (const b of list) {
          const el = els.get(b.id)!
          const key = `${prefix}|${width}|${b.id}|${el.innerHTML}`
          let height = cache.current.get(key)
          if (height === undefined) {
            height = measure.blockHeight(el)
            if (measure === domMeasurer) cache.current.set(key, height)
          }
          out.set(b.id, { id: b.id, sectionId: b.section, isSectionTitle: b.kind === 'title' || b.keepWithNext === true, height })
        }
        return out
      }
      if (cache.current.size > 4000) cache.current.clear()
      const docs = root.querySelectorAll<HTMLElement>(':scope > [data-factor]')
      const results = [...docs].map((doc) => {
        const factor = Number(doc.dataset.factor)
        const prefix = `${def.meta.id}|${cv.paperSize}|${cv.fontScale}|${factor}`
        // Page 1 (avec le grand en-tête) et page suivante (petit bandeau) : hauteurs utiles différentes.
        const [p1, pn] = doc.querySelectorAll<HTMLElement>(':scope > .a4-page')
        const mainM = measureColumn(p1.querySelector('.page-main'), probe.main, `${prefix}|main`)
        const sideM = measureColumn(p1.querySelector('.page-side'), probe.side, `${prefix}|side`)
        const mainH = [usable(p1.querySelector('.page-main')), usable(pn.querySelector('.page-main'))]
        const sideH = [usable(p1.querySelector('.page-side')), usable(pn.querySelector('.page-side'))]
        const sectionBlocksIn = (m: Map<string, Block>, list: CvBlock[], key: string) =>
          list.filter((b) => b.section === key).map((b) => m.get(b.id)!)
        const single = def.layout === 'single'
        const order = columnOrder(def)
        const keys = single ? [...def.main, ...def.side] : [...new Set([...order.main, ...order.side])]
        const head = single ? [] : sideHead(cv, def).map((b) => sideM.get(b.id)!)
        const sections: BalanceSection[] = keys.map((k) => ({
          key: k,
          home: single ? 'main' : homeOf(def, k),
          movable: !single && (def.movable ?? []).includes(k),
          blocks: { main: sectionBlocksIn(mainM, probe.main, k), side: sectionBlocksIn(sideM, probe.side, k) },
        }))
        if (head.length) sections.unshift({ key: '__head', home: 'side', movable: false, blocks: { side: head } })
        const result = chooseBalance({
          sections,
          order: single ? { main: keys, side: [] } : { main: order.main, side: ['__head', ...order.side] },
          pageHeight: { main: (i) => mainH[i === 0 ? 0 : 1], side: (i) => sideH[i === 0 ? 0 : 1] },
          single,
        })
        return { result, mainBlocks: result.main.flat(), mainH: mainH[0] }
      })
      const fit = chooseFit(results.map((r) => r.result))
      const chosen = results.find((r) => r.result === fit.result)!
      const ids = (pages: Block[][]) => pages.map((p) => p.map((b) => b.id))
      const assignment = Object.fromEntries(Object.entries(fit.result.assignment).filter(([k]) => k !== '__head')) as Assignment
      const base = { assignment, factor: fit.factor, sidePages: ids(fit.result.side) }
      // Ancienne option « tenir sur une page » : réduction visuelle de la colonne principale, si l'auto-ajustement n'a pas suffi.
      const scale = fitOnePage && fit.result.pages > 1 && (fit.result.sideMin ?? fit.result.side.length) <= 1 ? fitScale(chosen.mainBlocks, chosen.mainH) : null
      const next: Layout =
        scale !== null && scale < 1
          ? { ...base, pages: [chosen.mainBlocks.map((b) => b.id)], scale }
          : { ...base, pages: ids(fit.result.main), scale: 1 }
      hasLayout.current = true
      setLayout(next)
    }
    // Premier rendu : immédiat. Pendant la saisie : on attend une pause et l'ancienne mise en page reste affichée.
    let timer: ReturnType<typeof setTimeout> | undefined
    if (hasLayout.current) timer = setTimeout(run, RELAYOUT_DELAY_MS)
    else run()
    // Les polices peuvent arriver après le premier rendu et changer les hauteurs.
    document.fonts?.ready.then(() => {
      if (alive && timer === undefined) run()
    })
    return () => {
      alive = false
      if (timer !== undefined) clearTimeout(timer)
    }
  }, [probe, fitOnePage, measure, def, cv])

  const blocks = useMemo(() => buildBlocks(cv, def, layout?.assignment), [cv, def, layout?.assignment])
  const byId = new Map([...blocks.main, ...blocks.side].map((b) => [b.id, b]))
  const pick = (ids: string[] = []) => ids.map((id) => byId.get(id)).filter((b): b is CvBlock => b !== undefined)
  const pageCount = layout ? Math.max(layout.pages.length, layout.sidePages.length, 1) : 0
  const withSide = def.layout !== 'single'
  return (
    <div className="cv-document">
      <style>{def.css}</style>
      <div className="cv-measure" data-measure aria-hidden="true" ref={measureRef}>
        {FIT_FACTORS.map((f) => (
          <div key={f} data-factor={f}>
            <Page def={def} cv={cv} page={1} total={1} main={probe.main} side={withSide ? probe.side : null} factor={f} />
            <Page def={def} cv={cv} page={2} total={2} main={[]} side={withSide ? [] : null} factor={f} />
          </div>
        ))}
      </div>
      {showFitNote && layout && layout.factor < 1 && (
        <p className="cv-fit-note" role="status">
          Texte ajusté à {Math.round(layout.factor * 100)} % pour tenir sur {pageCount} page{pageCount > 1 ? 's' : ''}
        </p>
      )}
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
            factor={layout.factor}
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
