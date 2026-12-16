import { FONT_SCALE_MAX, FONT_SCALE_MIN, type PaperSize } from '../../domain/cv'

type Props = {
  paperSize: PaperSize
  fontScale: number
  onPaperSize: (v: PaperSize) => void
  onFontScale: (v: number) => void
}

/** Format du papier et taille du texte. */
export function PageOptions({ paperSize, fontScale, onPaperSize, onFontScale }: Props) {
  return (
    <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-white p-4">
      <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
        Format du papier
        <select value={paperSize} onChange={(e) => onPaperSize(e.target.value === 'A3' ? 'A3' : 'A4')}
          className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900">
          <option value="A4">A4</option>
          <option value="A3">A3</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
        Taille du texte ({Math.round(fontScale * 100)} %)
        <input type="range" aria-label="Taille du texte" min={FONT_SCALE_MIN} max={FONT_SCALE_MAX} step={0.05} value={fontScale}
          onChange={(e) => onFontScale(Number(e.target.value))} className="mt-1" />
      </label>
    </div>
  )
}
