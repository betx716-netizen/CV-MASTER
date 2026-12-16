import { createContext, useContext, type ReactNode } from 'react'

const input =
  'w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-[#C9A84C] focus:bg-white focus:ring-4 focus:ring-[#C9A84C]/15 font-medium normal-case tracking-normal'

/** Chemins des champs à surligner après un import (voir import/changed.ts). */
export const HighlightContext = createContext<ReadonlySet<string>>(new Set())

/** Classe CSS de surbrillance si le champ `path` vient d'être rempli par un import. */
export function useImportedClass(path?: string): string {
  const set = useContext(HighlightContext)
  return path && set.has(path) ? ' field-imported' : ''
}

type Props = {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  type?: string
  className?: string
  /** Identifiant posé sur le champ pour y donner le focus. */
  focusId?: string
  /** Chemin du champ dans le CV, pour la surbrillance après import. */
  path?: string
}

export function Field({ label, value, onChange, placeholder, type = 'text', className = '', focusId, path }: Props) {
  const imported = useImportedClass(path)
  return (
    <label className={`flex flex-col gap-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-stone-400 ${className}`}>
      {label}
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        data-focus-id={focusId}
        onChange={(e) => onChange(e.target.value)}
        className={input + imported}
      />
    </label>
  )
}

export function Section({ id, title, hint, children }: { id: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <section data-section={id} tabIndex={-1} className="scroll-mt-4 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm transition focus:outline-none focus-within:border-[#C9A84C]/60">
      <div className="mb-4 flex items-baseline justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-black uppercase italic tracking-tight text-[#1B3A5C]">
          <span aria-hidden="true" className="h-4 w-1 rounded-full bg-gradient-to-b from-[#C9A84C] to-[#9A7B2C]" />{title}
        </h2>
        {hint && <span className="text-[10px] font-medium text-stone-400">{hint}</span>}
      </div>
      {children}
    </section>
  )
}

export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-3 w-full rounded-xl border border-dashed border-stone-300 px-3 py-2 text-xs font-black uppercase tracking-wider text-[#9A7B2C] transition hover:border-[#C9A84C] hover:bg-[#C9A84C]/5"
    >
      + {label}
    </button>
  )
}

export function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label}
      className="rounded-lg px-2 text-lg leading-none text-stone-300 transition hover:bg-red-50 hover:text-red-600">
      ×
    </button>
  )
}
