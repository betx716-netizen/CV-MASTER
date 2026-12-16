import { templates } from '../../templates'
import type { TemplatePreview } from '../../templates/types'

type Props = {
  value: string
  onChange: (id: string) => void
  fitOnePage: boolean
  onFitOnePage: (v: boolean) => void
  /** Couleur du CV, reprise dans les vignettes. */
  accent?: string
}

export function TemplatePicker({ value, onChange, fitOnePage, onFitOnePage, accent = '#1f3a5f' }: Props) {
  return (
    <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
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
              <Thumb preview={t.preview} accent={accent} />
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

/** Vignette schématique d'un modèle Magic CV : bandeau, colonne, photo, pied de page. Légère, pas de rendu du CV. */
function Thumb({ preview, accent }: { preview: TemplatePreview; accent: string }) {
  const line = <span className="block h-1 rounded bg-slate-300" />
  const photo = preview.photo && (
    <span className={`h-3 w-3 shrink-0 bg-slate-400 ${preview.photo === 'round' ? 'rounded-full' : 'rounded-sm'}`} />
  )
  const inBand = preview.band !== 'none' || !preview.sideDark
  const side = preview.side && (
    <span
      className={`flex w-2/5 flex-col gap-1 p-0.5 ${preview.sideDark ? 'bg-slate-800' : 'bg-slate-100'}`}
    >
      {preview.sideDark && photo}
      <span className={`block h-1 rounded ${preview.sideDark ? 'bg-slate-500' : 'bg-slate-300'}`} />
      <span className={`block h-1 w-2/3 rounded ${preview.sideDark ? 'bg-slate-500' : 'bg-slate-300'}`} />
    </span>
  )
  return (
    <span aria-hidden="true" className="flex aspect-[210/297] w-full flex-col overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
      {preview.band !== 'none' ? (
        <span
          className="flex h-1/5 items-center gap-1 px-1"
          style={preview.band === 'accent' ? { background: accent } : { background: '#f5f5f4', borderBottom: `2px solid ${accent}` }}
        >
          {inBand && photo}
          <span className={`block h-1.5 w-1/2 rounded ${preview.band === 'accent' ? 'bg-white/80' : 'bg-slate-500'}`} />
        </span>
      ) : (
        !preview.sideDark && (
          <span className="flex items-center gap-1 px-1 py-1" style={{ borderBottom: `2px solid ${accent}` }}>
            {photo}
            <span className="block h-1.5 w-1/2 rounded" style={{ background: accent }} />
          </span>
        )
      )}
      <span className="flex flex-1 gap-1">
        {preview.side === 'left' && side}
        <span className="flex flex-1 flex-col gap-1 p-1">
          {line}{line}{line}{line}
        </span>
        {preview.side === 'right' && side}
      </span>
      {preview.footer && <span className="block h-1" style={{ background: accent }} />}
    </span>
  )
}
