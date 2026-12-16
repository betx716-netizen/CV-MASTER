import { templates } from '../../templates'

type Props = { value: string; onChange: (id: string) => void; fitOnePage: boolean; onFitOnePage: (v: boolean) => void }

export function TemplatePicker({ value, onChange, fitOnePage, onFitOnePage }: Props) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">Modèle</h2>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={fitOnePage} onChange={(e) => onFitOnePage(e.target.checked)} className="h-4 w-4" />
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
              className={`flex flex-col items-start gap-1 rounded-md border p-2 text-left text-sm ${on ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-200' : 'border-slate-200 hover:border-slate-400'}`}
            >
              <Thumb columns={t.columns} photo={t.hasPhoto} />
              <span className="font-medium text-slate-900">{t.name}</span>
              {t.atsSafe && (
                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">Compatible ATS</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Vignette schématique : légère, pas de rendu complet du CV. */
function Thumb({ columns, photo }: { columns: 1 | 2; photo: boolean }) {
  const line = <span className="block h-1 rounded bg-slate-300" />
  return (
    <span aria-hidden="true" className="flex aspect-[210/297] w-full gap-1 rounded-sm border border-slate-200 bg-white p-1">
      {columns === 2 && <span className="w-1/3 rounded-sm bg-slate-200" />}
      <span className="flex flex-1 flex-col gap-1">
        {photo && <span className="h-3 w-3 rounded-full bg-slate-300" />}
        <span className="block h-1.5 w-2/3 rounded bg-slate-500" />
        {line}{line}{line}{line}
      </span>
    </span>
  )
}
