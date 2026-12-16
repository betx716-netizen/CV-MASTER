import { useCallback, useDeferredValue, useEffect, useRef, useState } from 'react'
import type { CV } from '../domain/cv'
import { exportPdf } from '../export/exportPdf'
import { getCV, saveCV } from '../store/cvs'
import { SECTION_TITLES, type TitledSection } from '../templates/ats'
import { CvDocument } from '../templates/CvDocument'
import { EducationSection } from './sections/EducationSection'
import { ExperienceSection } from './sections/ExperienceSection'
import { IdentitySection } from './sections/IdentitySection'
import { LanguagesSection } from './sections/LanguagesSection'
import { ProfileSection } from './sections/ProfileSection'
import { TagsSection } from './sections/TagsSection'
import { TemplatePicker } from './sections/TemplatePicker'
import { handleShortcut } from './shortcuts'

export const AUTOSAVE_DELAY_MS = 500

type Props = { cvId: string; onBack?: () => void }

/** Formulaire à gauche, aperçu A4 en direct à droite, sauvegarde automatique. */
export function Editor({ cvId, onBack }: Props) {
  const [cv, setCv] = useState<CV | null>(null)
  const [missing, setMissing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [fitOnePage, setFitOnePage] = useState(false)
  const formRef = useRef<HTMLDivElement>(null)
  const current = useRef<TitledSection | 'identite'>('identite')
  const pendingFocus = useRef<string | null>(null)
  const unsaved = useRef<CV | null>(null)

  useEffect(() => {
    let alive = true
    getCV(cvId).then((found) => {
      if (!alive) return
      if (found) setCv(found)
      else setMissing(true)
    })
    return () => {
      alive = false
    }
  }, [cvId])

  // Sauvegarde 500 ms après la dernière modification.
  useEffect(() => {
    if (!unsaved.current) return
    const t = setTimeout(() => {
      const next = unsaved.current
      unsaved.current = null
      if (next) void saveCV(next).then(() => setSaving(false))
    }, AUTOSAVE_DELAY_MS)
    return () => clearTimeout(t)
  }, [cv])

  // Rien n'est perdu si l'opérateur quitte l'écran avant les 500 ms.
  useEffect(
    () => () => {
      if (unsaved.current) void saveCV(unsaved.current)
    },
    [],
  )

  const update = useCallback((fn: (c: CV) => CV) => {
    setCv((c) => {
      if (!c) return c
      const next = { ...fn(c), updatedAt: new Date().toISOString() }
      unsaved.current = next
      return next
    })
    setSaving(true)
  }, [])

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
        print: () => window.print(),
        exportPdf: () => exportPdf(),
        goToSection,
      })
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [addItem, goToSection])

  const preview = useDeferredValue(cv)

  if (missing) return <p className="p-8 text-slate-600">CV introuvable.</p>
  if (!cv || !preview) return <p className="p-8 text-slate-500">Chargement…</p>

  const onFocus = (e: React.FocusEvent) => {
    const s = (e.target as HTMLElement).closest<HTMLElement>('[data-section]')?.dataset.section
    if (s) current.current = s as TitledSection | 'identite'
  }

  return (
    <div className="flex h-screen flex-col bg-slate-100">
      <header className="no-print flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-2">
        {onBack && (
          <button type="button" onClick={onBack} className="rounded-md px-2 py-1 text-sm text-slate-700 hover:bg-slate-100">
            ← Clients
          </button>
        )}
        <h1 className="truncate text-base font-semibold text-slate-900">
          {[cv.identity.firstName, cv.identity.lastName].filter(Boolean).join(' ') || 'Nouveau CV'}
          <span className="ml-2 text-sm font-normal text-slate-500">{cv.label}</span>
        </h1>
        <span role="status" className="text-xs text-slate-500">{saving ? 'Enregistrement…' : 'Enregistré'}</span>
        <div className="ml-auto flex gap-2">
          <button type="button" onClick={() => window.print()} title="Ctrl+P"
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 hover:bg-slate-50">
            Imprimer
          </button>
          <button type="button" onClick={() => exportPdf()} title="Ctrl+S"
            className="rounded-md bg-blue-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-800">
            PDF
          </button>
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <div ref={formRef} onFocus={onFocus} className="no-print flex w-[46%] min-w-[420px] flex-col gap-3 overflow-y-auto p-4">
          <IdentitySection value={cv.identity} onChange={(identity) => update((c) => ({ ...c, identity }))} />
          <ProfileSection value={cv.profile} onChange={(profile) => update((c) => ({ ...c, profile }))} />
          <ExperienceSection items={cv.experiences} onChange={(experiences) => update((c) => ({ ...c, experiences }))} onAdd={() => addItem('experience')} />
          <EducationSection items={cv.education} onChange={(education) => update((c) => ({ ...c, education }))} onAdd={() => addItem('formation')} />
          <TagsSection id="competences" title={SECTION_TITLES.competences} hint="Alt+4 · Ctrl+Entrée pour ajouter" itemLabel="Compétence"
            items={cv.skills} onChange={(skills) => update((c) => ({ ...c, skills }))} onAdd={() => addItem('competences')} />
          <LanguagesSection items={cv.languages} onChange={(languages) => update((c) => ({ ...c, languages }))} onAdd={() => addItem('langues')} />
          <TagsSection id="interets" title={SECTION_TITLES.interets} hint="Alt+6 · Ctrl+Entrée pour ajouter" itemLabel="Centre d'intérêt"
            items={cv.interests} onChange={(interests) => update((c) => ({ ...c, interests }))} onAdd={() => addItem('interets')} />
          <TemplatePicker value={cv.templateId} onChange={(templateId) => update((c) => ({ ...c, templateId }))}
            fitOnePage={fitOnePage} onFitOnePage={setFitOnePage} />
          <p className="pb-4 text-xs text-slate-500">
            Raccourcis : Alt+1 à 6 = rubriques · Ctrl+Entrée = ajouter · Ctrl+P = imprimer · Ctrl+S = PDF
          </p>
        </div>
        <div data-testid="apercu" className="flex-1 overflow-auto bg-slate-200 p-6 print:overflow-visible print:bg-white print:p-0">
          <CvDocument cv={preview} fitOnePage={fitOnePage} />
        </div>
      </div>
    </div>
  )
}
