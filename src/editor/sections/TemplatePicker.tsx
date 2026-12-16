import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { templates } from '../../templates'
import { CvFirstPage } from '../../templates/CvDocument'
import { demoCV } from '../../templates/demo'

type Props = {
  value: string
  onChange: (id: string) => void
  fitOnePage: boolean
  onFitOnePage: (v: boolean) => void
  /** Couleur du CV, reprise dans les vignettes. */
  accent?: string
}

export function TemplatePicker({ value, onChange, fitOnePage, onFitOnePage, accent = '#1f3a5f' }: Props) {
  const [visible, ref] = useVisible<HTMLDivElement>()
  return (
    <div ref={ref} className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-black uppercase italic tracking-tight text-[#1B3A5C]">
          <span aria-hidden="true" className="h-4 w-1 rounded-full bg-gradient-to-b from-[#C9A84C] to-[#9A7B2C]" />Modèle
        </h2>
        <label className="flex items-center gap-2 text-xs font-bold text-stone-600">
          <input type="checkbox" checked={fitOnePage} onChange={(e) => onFitOnePage(e.target.checked)} className="h-4 w-4 accent-[#C9A84C]" />
          Tenir sur une page
        </label>
      </div>
      <div role="radiogroup" aria-label="Modèle" className="grid grid-cols-4 gap-2">
        {templates.map((t) => {
          const on = t.id === value
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(t.id)}
              className={`relative flex flex-col items-start gap-1.5 rounded-2xl border p-2 text-left text-sm transition ${on ? 'border-[#C9A84C] bg-[#C9A84C]/5 ring-4 ring-[#C9A84C]/20' : 'border-stone-200 hover:-translate-y-0.5 hover:border-stone-400 hover:shadow-md'}`}
            >
              <Thumb templateId={t.id} accent={accent} visible={visible} />
              <span className="text-xs font-black text-stone-900">{t.name}</span>
              {t.atsSafe && (
                <span className="rounded-full bg-gradient-to-br from-[#C9A84C] to-[#9A7B2C] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-black">Compatible ATS</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Vrai quand l'élément est (ou a été) affiché à l'écran. Sans IntersectionObserver (tests), toujours vrai. */
function useVisible<T extends HTMLElement>(): [boolean, React.RefObject<T>] {
  const ref = useRef<T>(null)
  const [visible, setVisible] = useState(typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    const el = ref.current
    if (visible || !el) return
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setVisible(true), { rootMargin: '200px' })
    io.observe(el)
    return () => io.disconnect()
  }, [visible])
  return [visible, ref]
}

const PAGE_PX = (210 / 25.4) * 96

/** Vrai miniature du modèle : page 1 du CV de démonstration, réduite par transform, mémorisée. */
const Thumb = memo(function Thumb({ templateId, accent, visible }: { templateId: string; accent: string; visible: boolean }) {
  const box = useRef<HTMLSpanElement>(null)
  const [scale, setScale] = useState(0.2)
  useLayoutEffect(() => {
    const el = box.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([e]) => e.contentRect.width > 0 && setScale(e.contentRect.width / PAGE_PX))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const cv = useMemo(() => ({ ...demoCV, templateId, accentColor: accent, paperSize: 'A4' as const, fontScale: 1 }), [templateId, accent])
  return (
    <span ref={box} data-testid={`vignette-${templateId}`} aria-hidden="true"
      className="relative block aspect-[210/297] w-full overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
      {visible && (
        <span className="pointer-events-none absolute left-0 top-0 block origin-top-left select-none" style={{ width: PAGE_PX, transform: `scale(${scale})` }}>
          <CvFirstPage cv={cv} />
        </span>
      )}
    </span>
  )
})
