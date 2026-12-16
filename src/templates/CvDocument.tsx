import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { CV, Identity } from '../domain/cv'
import { cleanText } from '../domain/sanitize'
import { fitScale, paginate, type Block } from '../render/paginate'
import { SECTION_TITLES, type SectionId, type TitledSection } from './ats'
import { getTemplate } from './index'
import { Contacts, Photo } from './parts'
import type { TemplateDef } from './types'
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

/** En colonne latérale, chaque compétence et chaque langue est un bloc, pour pouvoir continuer sur la page suivante. */
function skillsBlocks(cv: CV, split: boolean): CvBlock[] {
  const out: CvBlock[] = []
  if (split) {
    if (cv.skills.length > 0) {
      out.push(title('competences'))
      cv.skills.forEach((s, i) =>
        out.push({ id: `competences-${i}`, section: 'competences', kind: 'list', content: <ul className="cv-tags"><li>{s}</li></ul> }),
      )
    }
    if (cv.languages.length > 0) {
      out.push(title('langues'))
      cv.languages.forEach((l, i) =>
        out.push({
          id: `langues-${i}`,
          section: 'langues',
          kind: 'list',
          content: (
            <ul className="cv-langs">
              <li>
                <span className="cv-lang-name">{l.name}</span>
                {l.level && <span className="cv-lang-level"> : {l.level}</span>}
              </li>
            </ul>
          ),
        }),
      )
    }
    if (cv.interests.length > 0) {
      out.push(title('interets'), {
        id: 'interets',
        section: 'interets',
        kind: 'text',
        content: <p className="cv-text">{cv.interests.join(', ')}</p>,
      })
    }
    return out
  }
  if (cv.skills.length > 0) {
    out.push(title('competences'), {
      id: 'competences',
      section: 'competences',
      kind: 'list',
      content: (
        <ul className="cv-tags">
          {cv.skills.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      ),
    })
  }
  if (cv.languages.length > 0) {
    out.push(title('langues'), {
      id: 'langues',
      section: 'langues',
      kind: 'list',
      content: (
        <ul className="cv-langs">
          {cv.languages.map((l, i) => (
            <li key={i}>
              <span className="cv-lang-name">{l.name}</span>
              {l.level && <span className="cv-lang-level"> : {l.level}</span>}
            </li>
          ))}
        </ul>
      ),
    })
  }
  if (cv.interests.length > 0) {
    out.push(title('interets'), {
      id: 'interets',
      section: 'interets',
      kind: 'text',
      content: <p className="cv-text">{cv.interests.join(', ')}</p>,
    })
  }
  return out
}

/** Blocs de la colonne principale (paginés) et de la colonne latérale (page 1). */
function buildBlocks(cv: CV, def: TemplateDef): { main: CvBlock[]; side: CvBlock[] } {
  const withSidebar = def.layout !== 'single'
  const { Header } = def
  const identity: Identity = cv.identity
  const main: CvBlock[] = [
    {
      id: 'identite',
      section: 'identite',
      kind: 'header',
      content: <Header identity={identity} withContacts={!withSidebar} />,
    },
  ]
  if (cv.profile) {
    main.push(title('profil'), {
      id: 'profil',
      section: 'profil',
      kind: 'text',
      content: <p className="cv-text">{cv.profile}</p>,
    })
  }
  if (cv.experiences.length > 0) {
    main.push(title('experience'))
    cv.experiences.forEach((e, i) => {
      const org = [e.company, e.city].filter(Boolean).join(', ')
      main.push({
        id: `experience-${i}`,
        section: 'experience',
        kind: 'item',
        keepWithNext: e.bullets.length > 0,
        content: (
          <div className="cv-item-head">
            <div className="cv-item-main">
              <span className="cv-role">{e.role}</span>
              {org && <span className="cv-org">{org}</span>}
            </div>
            <div className="cv-dates">{dates(e.start, e.end)}</div>
          </div>
        ),
      })
      // Une puce par bloc : une expérience très longue continue sur la page suivante au lieu d'être coupée.
      e.bullets.forEach((b, j) =>
        main.push({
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
  }
  if (cv.education.length > 0) {
    main.push(title('formation'))
    cv.education.forEach((e, i) => {
      main.push({
        id: `formation-${i}`,
        section: 'formation',
        kind: 'item',
        content: (
          <div className="cv-item-head">
            <div className="cv-item-main">
              <span className="cv-role">{e.degree}</span>
              {e.school && <span className="cv-org">{e.school}</span>}
            </div>
            {e.year && <div className="cv-dates">{e.year}</div>}
          </div>
        ),
      })
    })
  }

  if (!withSidebar) return { main: [...main, ...skillsBlocks(cv, false)], side: [] }

  const side: CvBlock[] = []
  const hasContact = identity.phone || identity.email || identity.city
  if ((def.photoInSidebar && identity.photo) || hasContact) {
    side.push({
      id: 'contact',
      section: 'identite',
      kind: 'header',
      content: (
        <>
          {def.photoInSidebar && <Photo identity={identity} />}
          <Contacts identity={identity} />
        </>
      ),
    })
  }
  side.push(...skillsBlocks(cv, true))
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
  accent: string
  paper: 'A4' | 'A3'
  fontScale: number
  main: CvBlock[]
  side: CvBlock[] | null
  scale?: number
}

function Page({ def, accent, paper, fontScale, main, side, scale = 1 }: PageProps) {
  const style = { '--accent': accent, '--font-scale': fontScale } as CSSProperties
  const innerStyle: CSSProperties | undefined =
    scale < 1 ? { transform: `scale(${scale})`, transformOrigin: 'top left', width: `${100 / scale}%` } : undefined
  return (
    <section className={`a4-page paper-${paper.toLowerCase()} tpl-${def.meta.id}`} data-layout={def.layout} data-paper={paper} style={style}>
      <div className="page-main">
        <div className="page-main-inner" style={innerStyle}>
          {main.map((b) => (
            <BlockView key={b.id} block={b} />
          ))}
        </div>
      </div>
      {side && (
        <aside className="page-side">
          {side.map((b) => (
            <BlockView key={b.id} block={b} />
          ))}
        </aside>
      )}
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
      const measureColumn = (col: HTMLElement | null, list: CvBlock[]) => {
        if (!col) return { blocks: [] as Block[], height: Infinity }
        const measured = measure.pageHeight(col)
        const els = new Map<string, HTMLElement>()
        col.querySelectorAll<HTMLElement>('[data-block-id]').forEach((el) => els.set(el.dataset.blockId!, el))
        return {
          // Sans mise en page (0), tout tient sur une page. Marge d'un pixel contre les arrondis.
          height: measured > 0 ? measured - 1 : Infinity,
          blocks: list.map((b) => ({
            id: b.id,
            sectionId: b.section,
            isSectionTitle: b.kind === 'title' || b.keepWithNext === true,
            height: measure.blockHeight(els.get(b.id)!),
          })),
        }
      }
      const main = measureColumn(root.querySelector<HTMLElement>('.page-main'), blocks.main)
      const side = measureColumn(root.querySelector<HTMLElement>('.page-side'), blocks.side)
      const ids = (pages: Block[][]) => pages.map((p) => p.map((b) => b.id))
      const sidePages = ids(paginate(side.blocks, side.height))
      const scale = fitOnePage && sidePages.length <= 1 ? fitScale(main.blocks, main.height) : null
      const next: Layout =
        scale !== null && scale < 1
          ? { pages: [main.blocks.map((b) => b.id)], sidePages, scale }
          : { pages: ids(paginate(main.blocks, main.height)), sidePages, scale: 1 }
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
  const pageCount = layout ? Math.max(layout.pages.length, layout.sidePages.length) : 0
  const withSide = def.layout !== 'single'
  return (
    <div className="cv-document">
      <style>{def.css}</style>
      <div className="cv-measure" data-measure aria-hidden="true" ref={measureRef}>
        <Page def={def} accent={cv.accentColor} paper={cv.paperSize} fontScale={cv.fontScale} main={blocks.main} side={withSide ? blocks.side : null} />
      </div>
      {layout &&
        Array.from({ length: pageCount }, (_, i) => (
          <Page
            key={i}
            def={def}
            accent={cv.accentColor} paper={cv.paperSize} fontScale={cv.fontScale}
            main={pick(layout.pages[i])}
            side={withSide ? pick(layout.sidePages[i]) : null}
            scale={layout.scale}
          />
        ))}
    </div>
  )
}
