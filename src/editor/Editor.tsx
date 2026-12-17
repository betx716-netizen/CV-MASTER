import { AccountBar } from '../account/UsageBadge'
import { ArrowLeft, Info, MessageSquareText, Printer, Target, Upload } from 'lucide-react'
import { btnDark, btnGold } from '../ui/brand'
import { useAccount } from '../account/AccountContext'
import { useCallback, useDeferredValue, useMemo, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { CV, PaperSize } from '../domain/cv'
import { exportPdf } from '../export/exportPdf'
import { ShareMenu } from '../export/ShareMenu'
import { getCV, listVersions, saveCV } from '../store/cvs'
import { TailorPanel } from '../tailor/TailorPanel'
import { SECTION_TITLES, type TitledSection } from '../templates/ats'
import { CvDocument } from '../templates/CvDocument'
import { HighlightContext } from './sections/Field'
import { EducationSection } from './sections/EducationSection'
import { ExperienceSection } from './sections/ExperienceSection'
import { IdentitySection } from './sections/IdentitySection'
import { LanguagesSection } from './sections/LanguagesSection'
import { ProfileSection } from './sections/ProfileSection'
import { TagsSection } from './sections/TagsSection'
import { PageOptions } from './sections/PageOptions'
import { TemplatePicker } from './sections/TemplatePicker'
import { handleShortcut } from './shortcuts'
import { onAiResult } from '../ai/events'
import { mergeParsed } from '../ai/merge'
import { exampleFor, showsExample } from './example'

export const AUTOSAVE_DELAY_MS = 500

type SaveStatus = 'saved' | 'saving' | 'error'
const STATUS_TEXT: Record<SaveStatus, string> = {
  saved: 'Enregistré',
  saving: 'Enregistrement…',
  error: "Échec de l'enregistrement, nouvel essai…",
}

/** Durée pendant laquelle les champs remplis par un import restent surlignés. */
export const HIGHLIGHT_MS = 5000

type Props = {
  cvId: string
  onBack?: () => void
  onGuided?: () => void
  onImport?: () => void
  /** Ouvre une autre version du même client (sélecteur de versions, version adaptée). */
  onOpenCv?: (cvId: string) => void
  highlight?: string[]
}

/** Formulaire à gauche, aperçu A4 en direct à droite, sauvegarde automatique. */
export function Editor({ cvId, onBack, onGuided, onImport, onOpenCv, highlight }: Props) {
  const { aiEnabled, aiOffReason, subscription } = useAccount()
  const [cv, setCv] = useState<CV | null>(null)
  const [missing, setMissing] = useState(false)
  const [status, setStatus] = useState<SaveStatus>('saved')
  const [retry, setRetry] = useState(0)
  const [fitOnePage, setFitOnePage] = useState(false)
  const [tailoring, setTailoring] = useState(false)
  const [versions, setVersions] = useState<CV[]>([])
  const formRef = useRef<HTMLDivElement>(null)
  const current = useRef<TitledSection | 'identite'>('identite')
  const pendingFocus = useRef<string | null>(null)
  /** Dernière version du CV, lue par les mises à jour (les updaters de setState restent purs). */
  const latest = useRef<CV | null>(null)
  /** Modification pas encore écrite en base. Gardée tant que l'écriture n'a pas réussi. */
  const unsaved = useRef<CV | null>(null)
  const mounted = useRef(true)

  useEffect(() => {
    let alive = true
    getCV(cvId).then((found) => {
      if (!alive) return
      if (found) {
        latest.current = found
        setCv(found)
      }
      else setMissing(true)
    })
    return () => {
      alive = false
    }
  }, [cvId])

  const clientId = cv?.clientId
  useEffect(() => {
    if (!clientId) return
    let alive = true
    void listVersions(clientId).then((v) => alive && setVersions(v))
    return () => {
      alive = false
    }
  }, [clientId])

  const flush = useCallback(async () => {
    const next = unsaved.current
    if (!next) return
    try {
      await saveCV(next)
      // Une frappe plus récente reste en attente : on ne l'efface pas.
      if (unsaved.current === next) unsaved.current = null
      if (mounted.current && !unsaved.current) setStatus('saved')
    } catch {
      if (!mounted.current) return
      setStatus('error')
      setRetry((n) => n + 1) // relance le minuteur de sauvegarde
    }
  }, [])

  // Sauvegarde 500 ms après la dernière modification (ou nouvel essai après un échec).
  useEffect(() => {
    if (!unsaved.current) return
    const t = setTimeout(() => void flush(), AUTOSAVE_DELAY_MS)
    return () => clearTimeout(t)
  }, [cv, retry, flush])

  // Rien n'est perdu si l'opérateur quitte l'écran avant les 500 ms.
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      const pending = unsaved.current
      if (pending) saveCV(pending).catch((e: unknown) => console.error("Échec de l'enregistrement du CV", e))
    }
  }, [])

  // Fermeture d'onglet / PWA rechargée : on écrit tout de suite ce qui attend (le démontage React n'est pas garanti).
  useEffect(() => {
    const save = () => {
      const pending = unsaved.current
      if (pending) saveCV(pending).catch((e: unknown) => console.error("Échec de l'enregistrement du CV", e))
    }
    window.addEventListener('beforeunload', save)
    window.addEventListener('pagehide', save)
    return () => {
      window.removeEventListener('beforeunload', save)
      window.removeEventListener('pagehide', save)
    }
  }, [])

  const update = useCallback((fn: (c: CV) => CV) => {
    const base = latest.current
    if (!base) return
    const next = { ...fn(base), updatedAt: new Date().toISOString() }
    latest.current = next
    unsaved.current = next
    setCv(next)
    setStatus((s) => (s === 'error' ? s : 'saving'))
  }, [])

  // Extraction IA terminée en arrière-plan : fusion dans l'état ouvert, puis sauvegarde automatique.
  useEffect(
    () =>
      onAiResult(cvId, (parsed) => {
        if (!latest.current) return false
        update((c) => mergeParsed(c, parsed))
        return true
      }),
    [cvId, update],
  )

  const addItem = useCallback(
    (section: TitledSection | 'identite') => {
      if (!cv) return
      const id = crypto.randomUUID()
      switch (section) {
        case 'experience':
          pendingFocus.current = id
          update((c) => ({ ...c, experiences: [...c.experiences, { id, role: '', company: '', city: '', start: '', end: null, bullets: [] }] }))
          break
        case 'formation':
          pendingFocus.current = id
          update((c) => ({ ...c, education: [...c.education, { id, degree: '', school: '', year: '' }] }))
          break
        case 'competences':
          pendingFocus.current = `competences-${cv.skills.length}`
          update((c) => ({ ...c, skills: [...c.skills, ''] }))
          break
        case 'langues':
          pendingFocus.current = `langues-${cv.languages.length}`
          update((c) => ({ ...c, languages: [...c.languages, { name: '', level: '' }] }))
          break
        case 'interets':
          pendingFocus.current = `interets-${cv.interests.length}`
          update((c) => ({ ...c, interests: [...c.interests, ''] }))
          break
        default:
          return
      }
      current.current = section
    },
    [cv, update],
  )

  useEffect(() => {
    const id = pendingFocus.current
    if (!id) return
    pendingFocus.current = null
    formRef.current?.querySelector<HTMLElement>(`[data-focus-id="${CSS.escape(id)}"]`)?.focus()
  }, [cv])

  const goToSection = useCallback((s: TitledSection) => {
    const section = formRef.current?.querySelector<HTMLElement>(`[data-section="${s}"]`)
    if (!section) return
    current.current = s
    section.scrollIntoView?.({ block: 'start', behavior: 'smooth' })
    const target = section.querySelector<HTMLElement>('[data-focus-id]') ?? section
    target.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) =>
      handleShortcut(e, {
        addItem: () => addItem(current.current),
        print: () => cv && !showsExample(cv) && exportPdf(cv),
        exportPdf: () => cv && !showsExample(cv) && exportPdf(cv),
        goToSection,
      })
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [addItem, goToSection, cv])

  /** Enregistre la saisie en cours avant que l'IA relise le CV en base. */
  const openTailor = useCallback(async () => {
    await flush()
    if (mounted.current && !unsaved.current) setTailoring(true) // échec d'enregistrement : le message reste affiché, pas d'IA sur un CV périmé
  }, [flush])

  const preview = useDeferredValue(cv)
  const example = preview !== null && showsExample(preview)
  const shown = useMemo(() => (preview && example ? exampleFor(preview) : preview), [preview, example])
  const loaded = cv !== null && preview !== null // le formulaire n'est affiché que dans ce cas
  // Champs remplis par un import : surbrillance ~5 s (chemins des champs, voir import/changed.ts).
  const [active, setActive] = useState<ReadonlySet<string>>(() => new Set(highlight))
  useEffect(() => {
    if (!loaded || !highlight?.length) return
    setActive(new Set(highlight))
    const t = setTimeout(() => setActive(new Set()), HIGHLIGHT_MS)
    return () => clearTimeout(t)
  }, [loaded, highlight])

  if (missing) return <p className="min-h-screen bg-[#050505] p-8 text-stone-400">CV introuvable.</p>
  if (!cv || !preview) return <p className="min-h-screen bg-[#050505] p-8 text-xs font-black uppercase tracking-[0.3em] text-stone-400">Chargement…</p>

  const onFocus = (e: React.FocusEvent) => {
    const s = (e.target as HTMLElement).closest<HTMLElement>('[data-section]')?.dataset.section
    if (s) current.current = s as TitledSection | 'identite'
  }

  const aiOff = !aiEnabled ? (aiOffReason ?? 'IA indisponible') : null
  return (
    <div className="flex h-screen flex-col bg-[#0a0a0a]">
      <header className="no-print border-b border-white/5 bg-[#050505] text-white">
        <div className="flex items-center gap-3 px-4 py-2.5">
          {onBack && (
            <button type="button" onClick={onBack} className={btnDark} title="Retour au tableau de bord">
              <ArrowLeft size={16} aria-hidden="true" />Clients
            </button>
          )}
          <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#C9A84C] to-[#9A7B2C] text-sm font-black italic text-black">M</span>
          <div className="min-w-0">
            <h1 className="truncate text-base font-black italic leading-tight tracking-tight text-white">
              {[cv.identity.firstName, cv.identity.lastName].filter(Boolean).join(' ') || 'Nouveau CV'}
              <span className="ml-2 text-xs font-bold not-italic text-stone-400">{cv.label}</span>
            </h1>
            <span role="status" className={`flex items-center gap-1 text-[11px] font-semibold ${status === 'error' ? 'text-red-400' : status === 'saving' ? 'text-stone-400' : 'text-emerald-400'}`}>
              {STATUS_TEXT[status]}
            </span>
          </div>
          {onOpenCv && versions.length > 1 && (
            <select aria-label="Version du CV" value={cv.id} onChange={(e) => e.target.value !== cv.id && onOpenCv(e.target.value)}
              className="max-w-52 truncate rounded-xl border border-[#C9A84C]/40 bg-[#C9A84C]/10 px-3 py-1.5 text-xs font-bold text-[#E5C977] outline-none focus:border-[#C9A84C] [&>option]:bg-[#111] [&>option]:text-white">
              {versions.map((v) => (
                <option key={v.id} value={v.id}>{`V${v.version} · ${v.label}${v.id === cv.id ? ' (en cours)' : ''}`}</option>
              ))}
            </select>
          )}
          <div className="ml-auto flex items-center gap-2">
            <AccountBar />
            <button type="button" onClick={() => exportPdf(cv)} disabled={showsExample(cv)}
              title={showsExample(cv) ? 'Remplissez le CV avant d\'imprimer' : 'Ctrl+P · Ctrl+S'} className={`${btnGold} ml-1 disabled:cursor-not-allowed disabled:opacity-50`}>
              <Printer size={16} aria-hidden="true" />Imprimer
            </button>
            <ShareMenu cv={cv} disabled={showsExample(cv)} cyberName={subscription?.cyberName} />
          </div>
        </div>
        <div className="flex items-center gap-2 border-t border-white/5 px-4 py-2">
          {onGuided && (
            <button type="button" onClick={onGuided}
              className={`${btnDark} py-1.5 ${isEmpty(cv) ? 'border-[#C9A84C]/60 bg-[#C9A84C]/10 text-[#E5C977]' : ''}`}>
              <MessageSquareText size={15} aria-hidden="true" />Entretien guidé
            </button>
          )}
          {onImport && (
            <button type="button" onClick={onImport} disabled={!aiEnabled} title={aiOffReason ?? undefined} className={`${btnDark} py-1.5`}>
              <Upload size={15} aria-hidden="true" />Importer
            </button>
          )}
          {onOpenCv && (
            <button type="button" onClick={() => void openTailor()} disabled={!aiEnabled} title={aiOffReason ?? undefined} className={`${btnDark} py-1.5`}>
              <Target size={15} aria-hidden="true" />Adapter à une offre
            </button>
          )}
          {aiOff && (onImport || onOpenCv) && (
            <span className="ml-1 inline-flex min-w-0 items-center gap-1.5 text-xs text-amber-200/80">
              <Info size={14} className="shrink-0" aria-hidden="true" />
              <span className="truncate">Import et adaptation indisponibles : {aiOff}</span>
            </span>
          )}
          <span className="ml-auto hidden text-[11px] text-stone-400 xl:inline">Alt+1…6 rubriques · Ctrl+Entrée ajouter · Ctrl+P imprimer</span>
        </div>
      </header>
      {tailoring && onOpenCv && (
        <div className="no-print fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-black/70 p-6 backdrop-blur-sm">
          <div className="w-full max-w-xl">
            <TailorPanel cvId={cvId} onOpen={(id) => { setTailoring(false); onOpenCv(id) }} onClose={() => setTailoring(false)} />
          </div>
        </div>
      )}
      <div className="flex min-h-0 flex-1">
        <HighlightContext.Provider value={active}>
        <div ref={formRef} onFocus={onFocus} className="no-print flex w-[46%] min-w-[420px] flex-col gap-4 overflow-y-auto bg-stone-100 p-5">
          <IdentitySection value={cv.identity} onChange={(identity) => update((c) => ({ ...c, identity }))} />
          <ProfileSection value={cv.profile} onChange={(profile) => update((c) => ({ ...c, profile }))} />
          <ExperienceSection items={cv.experiences} onChange={(experiences) => update((c) => ({ ...c, experiences }))} onAdd={() => addItem('experience')} />
          <EducationSection items={cv.education} onChange={(education) => update((c) => ({ ...c, education }))} onAdd={() => addItem('formation')} />
          <TagsSection id="competences" title={SECTION_TITLES.competences} hint="Alt+4 · Ctrl+Entrée pour ajouter" itemLabel="Compétence"
            items={cv.skills} onChange={(skills) => update((c) => ({ ...c, skills }))} onAdd={() => addItem('competences')} />
          <TagsSection id="outils" title="Outils informatiques" hint="Ctrl+Entrée pour ajouter" itemLabel="Outil"
            items={cv.itTools} onChange={(itTools) => update((c) => ({ ...c, itTools }))}
            onAdd={() => { pendingFocus.current = `outils-${cv.itTools.length}`; update((c) => ({ ...c, itTools: [...c.itTools, ''] })) }} />
          <TagsSection id="qualites" title="Qualités" hint="Ctrl+Entrée pour ajouter" itemLabel="Qualité"
            items={cv.softSkills} onChange={(softSkills) => update((c) => ({ ...c, softSkills }))}
            onAdd={() => { pendingFocus.current = `qualites-${cv.softSkills.length}`; update((c) => ({ ...c, softSkills: [...c.softSkills, ''] })) }} />
          <LanguagesSection items={cv.languages} onChange={(languages) => update((c) => ({ ...c, languages }))} onAdd={() => addItem('langues')} />
          <TagsSection id="interets" title={SECTION_TITLES.interets} hint="Alt+6 · Ctrl+Entrée pour ajouter" itemLabel="Centre d'intérêt"
            items={cv.interests} onChange={(interests) => update((c) => ({ ...c, interests }))} onAdd={() => addItem('interets')} />
          <TemplatePicker value={cv.templateId} accent={cv.accentColor} onChange={(templateId) => update((c) => ({ ...c, templateId }))}
            fitOnePage={fitOnePage} onFitOnePage={setFitOnePage} />
          <PageOptions paperSize={cv.paperSize} fontScale={cv.fontScale}
            onPaperSize={(paperSize) => update((c) => ({ ...c, paperSize }))} onFontScale={(fontScale) => update((c) => ({ ...c, fontScale }))} />
          <p className="pb-4 text-xs text-stone-400">
            Raccourcis : Alt+1 à 6 = rubriques · Ctrl+Entrée = ajouter · Ctrl+P = imprimer · Ctrl+S = PDF
          </p>
        </div>
        </HighlightContext.Provider>
        <PreviewPane paperSize={preview.paperSize} example={example}>
          <CvDocument cv={shown ?? preview} fitOnePage={fitOnePage} showFitNote />
        </PreviewPane>
      </div>
    </div>
  )
}

/** CV encore vierge : rien de saisi nulle part. */
function isEmpty(cv: CV): boolean {
  const { firstName, lastName, title, phone, city } = cv.identity
  return ![firstName, lastName, title, phone, city, cv.profile].some(Boolean) && !cv.experiences.length && !cv.education.length
    && !cv.skills.length && !cv.itTools.length && !cv.softSkills.length && !cv.languages.length && !cv.interests.length
}

/** Largeur d'une page en px CSS (A4 210 mm, A3 297 mm). */
const PAGE_WIDTH_PX = { A4: (210 / 25.4) * 96, A3: (297 / 25.4) * 96 }
const PREVIEW_PADDING_PX = 48

/** Aperçu réduit à la largeur du panneau (écrans 1366 px) ; l'impression reste à 100 % (voir print.css). */
function PreviewPane({ paperSize, example, children }: { paperSize: PaperSize; example: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width
      if (w > 0) setScale(Math.min(1, (w - PREVIEW_PADDING_PX) / PAGE_WIDTH_PX[paperSize]))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [paperSize])
  return (
    <div className={`relative flex min-w-0 flex-1 ${example ? 'no-print' : ''}`}>
      {example && (
        <p data-testid="exemple" className="no-print pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2 rounded-full border border-[#C9A84C]/40 bg-black/70 px-3 py-1 text-[11px] font-bold text-[#E5C977] backdrop-blur">
          Exemple — remplissez le formulaire
        </p>
      )}
      <div ref={ref} data-testid="apercu" data-example={example ? 'true' : undefined} style={{ '--preview-scale': scale } as CSSProperties}
        className="cv-preview cv-preview-dark flex-1 overflow-y-auto overflow-x-hidden bg-[#0a0a0a] bg-[radial-gradient(ellipse_at_top,rgba(27,58,92,0.45),transparent_60%)] p-6 print:overflow-visible print:bg-white print:bg-none print:p-0">
        {children}
      </div>
    </div>
  )
}
