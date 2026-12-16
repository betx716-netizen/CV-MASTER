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
    <div className="grid grid-cols-2 gap-3 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
      <label className="flex flex-col gap-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-stone-400">
        Format du papier
        <select value={paperSize} onChange={(e) => onPaperSize(e.target.value === 'A3' ? 'A3' : 'A4')}
          className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 outline-none transition focus:border-[#C9A84C] focus:bg-white focus:ring-4 focus:ring-[#C9A84C]/15 font-medium normal-case tracking-normal">
          <option value="A4">A4</option>
          <option value="A3">A3</option>
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-stone-400">
        Taille du texte ({Math.round(fontScale * 100)} %)
        <input type="range" aria-label="Taille du texte" min={FONT_SCALE_MIN} max={FONT_SCALE_MAX} step={0.05} value={fontScale}
          onChange={(e) => onFontScale(Number(e.target.value))} className="mt-1 accent-[#C9A84C]" />
      </label>
    </div>
  )
}
