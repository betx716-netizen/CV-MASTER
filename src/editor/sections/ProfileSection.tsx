import { SECTION_TITLES } from '../../templates/ats'
import { Section, useImportedClass } from './Field'

export const PROFILE_MAX = 600

export function ProfileSection({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const imported = useImportedClass('profile')
  return (
    <Section id="profil" title={SECTION_TITLES.profil} hint="Alt+1">
      <label className="flex flex-col gap-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-stone-600">
        <span className="sr-only">{SECTION_TITLES.profil}</span>
        <textarea
          aria-label={SECTION_TITLES.profil}
          data-focus-id="profil"
          rows={4}
          maxLength={PROFILE_MAX}
          value={value}
          onChange={(e) => onChange(e.target.value.slice(0, PROFILE_MAX))}
          placeholder="3 ou 4 phrases : qui est le client, ce qu'il sait faire, ce qu'il cherche."
          className={`w-full resize-y rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 outline-none transition focus:border-[#C9A84C] focus:bg-white focus:ring-4 focus:ring-[#C9A84C]/15 font-medium normal-case tracking-normal${imported}`}
        />
      </label>
      <p className={`mt-1 text-right text-xs ${value.length >= PROFILE_MAX ? 'text-red-600' : 'text-slate-400'}`}>
        {value.length} / {PROFILE_MAX}
      </p>
    </Section>
  )
}
