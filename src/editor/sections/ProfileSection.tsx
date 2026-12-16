import { SECTION_TITLES } from '../../templates/ats'
import { Section, useImportedClass } from './Field'

export const PROFILE_MAX = 600

export function ProfileSection({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const imported = useImportedClass('profile')
  return (
    <Section id="profil" title={SECTION_TITLES.profil} hint="Alt+1">
      <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
        <span className="sr-only">{SECTION_TITLES.profil}</span>
        <textarea
          aria-label={SECTION_TITLES.profil}
          data-focus-id="profil"
          rows={4}
          maxLength={PROFILE_MAX}
          value={value}
          onChange={(e) => onChange(e.target.value.slice(0, PROFILE_MAX))}
          placeholder="3 ou 4 phrases : qui est le client, ce qu'il sait faire, ce qu'il cherche."
          className={`w-full resize-y rounded-md border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-200${imported}`}
        />
      </label>
      <p className={`mt-1 text-right text-xs ${value.length >= PROFILE_MAX ? 'text-red-600' : 'text-slate-400'}`}>
        {value.length} / {PROFILE_MAX}
      </p>
    </Section>
  )
}
