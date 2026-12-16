import { useContext } from 'react'
import { AddButton, HighlightContext, RemoveButton, Section } from './Field'

type Props = {
  id: 'competences' | 'interets' | 'outils' | 'qualites'
  title: string
  hint: string
  itemLabel: string
  items: string[]
  onChange: (v: string[]) => void
  onAdd: () => void
}

/** Liste de mots courts (compétences, centres d'intérêt). */
export function TagsSection({ id, title, hint, itemLabel, items, onChange, onAdd }: Props) {
  const imported = useContext(HighlightContext)
  const root = { competences: 'skills', interets: 'interests', outils: 'itTools', qualites: 'softSkills' }[id]
  return (
    <Section id={id} title={title} hint={hint}>
      <div className="grid grid-cols-2 gap-2">
        {items.map((x, i) => (
          <div key={i} className="flex items-center gap-1">
            <input
              aria-label={itemLabel}
              value={x}
              data-focus-id={`${id}-${i}`}
              onChange={(e) => onChange(items.map((y, j) => (j === i ? e.target.value : y)))}
              className={`w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-200${imported.has(`${root}.${i}`) ? ' field-imported' : ''}`}
            />
            <RemoveButton label={`Supprimer : ${x || itemLabel}`} onClick={() => onChange(items.filter((_, j) => j !== i))} />
          </div>
        ))}
      </div>
      <AddButton label={`Ajouter : ${itemLabel.toLowerCase()}`} onClick={onAdd} />
    </Section>
  )
}
