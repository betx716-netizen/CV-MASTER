import { createContext, useContext, type ReactNode } from 'react'

const input =
  'w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-200'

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
    <label className={`flex flex-col gap-1 text-xs font-medium text-slate-600 ${className}`}>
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
    <section data-section={id} tabIndex={-1} className="scroll-mt-4 rounded-lg border border-slate-200 bg-white p-4 focus:outline-none">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        {hint && <span className="text-xs text-slate-400">{hint}</span>}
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
      className="mt-2 rounded-md border border-dashed border-slate-300 px-3 py-1.5 text-sm text-blue-700 hover:border-blue-500 hover:bg-blue-50"
    >
      + {label}
    </button>
  )
}

export function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label}
      className="rounded px-2 text-lg leading-none text-slate-400 hover:bg-red-50 hover:text-red-600">
      ×
    </button>
  )
}
