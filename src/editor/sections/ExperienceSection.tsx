import type { Experience } from '../../domain/cv'
import { SECTION_TITLES } from '../../templates/ats'
import { AddButton, Field, RemoveButton, Section, useImportedClass } from './Field'

type Props = { items: Experience[]; onChange: (v: Experience[]) => void; onAdd: () => void }

export function ExperienceSection({ items, onChange, onAdd }: Props) {
  const update = (i: number, patch: Partial<Experience>) => onChange(items.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  return (
    <Section id="experience" title={SECTION_TITLES.experience} hint="Alt+2 · Ctrl+Entrée pour ajouter">
      <div className="flex flex-col gap-3">
        {items.map((x, i) => (
          <div key={x.id} className="rounded-2xl border border-stone-200 bg-stone-50/60 p-4">
            <div className="flex items-start gap-2">
              <div className="grid flex-1 grid-cols-2 gap-2">
                <Field label="Poste" path={`experiences.${x.id}.role`} value={x.role} onChange={(v) => update(i, { role: v })} focusId={x.id} />
                <Field label="Entreprise" path={`experiences.${x.id}.company`} value={x.company} onChange={(v) => update(i, { company: v })} />
                <Field label="Ville" path={`experiences.${x.id}.city`} value={x.city} onChange={(v) => update(i, { city: v })} />
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Début" path={`experiences.${x.id}.start`} value={x.start} onChange={(v) => update(i, { start: v })} placeholder="2022" />
                  <Field label="Fin" path={`experiences.${x.id}.end`} value={x.end ?? ''} onChange={(v) => update(i, { end: v || null })} placeholder="Aujourd'hui" />
                </div>
              </div>
              <RemoveButton label="Supprimer cette expérience" onClick={() => onChange(items.filter((_, j) => j !== i))} />
            </div>
            <Bullets id={x.id} value={x.bullets} onChange={(bullets) => update(i, { bullets })} />
          </div>
        ))}
      </div>
      <AddButton label="Ajouter une expérience" onClick={onAdd} />
    </Section>
  )
}

function Bullets({ id, value, onChange }: { id: string; value: string[]; onChange: (v: string[]) => void }) {
  const imported = useImportedClass(`experiences.${id}.bullets`)
  return (
    <label className="mt-2 flex flex-col gap-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-stone-400">
      Missions (une par ligne)
      <textarea
        rows={3}
        value={value.join('\n')}
        onChange={(e) => onChange(e.target.value.split('\n'))}
        className={`w-full resize-y rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 outline-none transition focus:border-[#C9A84C] focus:bg-white focus:ring-4 focus:ring-[#C9A84C]/15 font-medium normal-case tracking-normal${imported}`}
      />
    </label>
  )
}
