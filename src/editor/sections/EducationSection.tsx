import type { Education } from '../../domain/cv'
import { SECTION_TITLES } from '../../templates/ats'
import { AddButton, Field, RemoveButton, Section } from './Field'

type Props = { items: Education[]; onChange: (v: Education[]) => void; onAdd: () => void }

export function EducationSection({ items, onChange, onAdd }: Props) {
  const update = (i: number, patch: Partial<Education>) => onChange(items.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  return (
    <Section id="formation" title={SECTION_TITLES.formation} hint="Alt+3 · Ctrl+Entrée pour ajouter">
      <div className="flex flex-col gap-2">
        {items.map((x, i) => (
          <div key={x.id} className="flex items-end gap-2">
            <Field label="Diplôme" path={`education.${x.id}.degree`} value={x.degree} onChange={(v) => update(i, { degree: v })} focusId={x.id} className="flex-[2]" />
            <Field label="École" path={`education.${x.id}.school`} value={x.school} onChange={(v) => update(i, { school: v })} className="flex-[2]" />
            <Field label="Année" path={`education.${x.id}.year`} value={x.year} onChange={(v) => update(i, { year: v })} className="flex-1" />
            <RemoveButton label="Supprimer cette formation" onClick={() => onChange(items.filter((_, j) => j !== i))} />
          </div>
        ))}
      </div>
      <AddButton label="Ajouter une formation" onClick={onAdd} />
    </Section>
  )
}
