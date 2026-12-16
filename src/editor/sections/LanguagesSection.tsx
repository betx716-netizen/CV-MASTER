import type { Language } from '../../domain/cv'
import { SECTION_TITLES } from '../../templates/ats'
import { AddButton, Field, RemoveButton, Section } from './Field'

type Props = { items: Language[]; onChange: (v: Language[]) => void; onAdd: () => void }

export function LanguagesSection({ items, onChange, onAdd }: Props) {
  const update = (i: number, patch: Partial<Language>) => onChange(items.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  return (
    <Section id="langues" title={SECTION_TITLES.langues} hint="Alt+5 · Ctrl+Entrée pour ajouter">
      <div className="flex flex-col gap-2">
        {items.map((x, i) => (
          <div key={i} className="flex items-end gap-2">
            <Field label="Langue" path={`languages.${i}.name`} value={x.name} onChange={(v) => update(i, { name: v })} focusId={`langues-${i}`} className="flex-1" />
            <Field label="Niveau" path={`languages.${i}.level`} value={x.level} onChange={(v) => update(i, { level: v })} placeholder="Courant" className="flex-1" />
            <RemoveButton label="Supprimer cette langue" onClick={() => onChange(items.filter((_, j) => j !== i))} />
          </div>
        ))}
      </div>
      <AddButton label="Ajouter une langue" onClick={onAdd} />
    </Section>
  )
}
