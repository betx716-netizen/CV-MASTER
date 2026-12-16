import type { ReactNode } from 'react'

/** Identité « Magic CV » : noir profond, halos marine et or, accents dorés. Classes partagées par tous les écrans. */

export const GOLD = '#C9A84C'

/** Bouton principal : dégradé or. */
export const btnGold =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-[#C9A84C] to-[#9A7B2C] px-5 py-2.5 text-sm font-black uppercase tracking-wider text-black shadow-[0_10px_30px_rgba(201,168,76,0.25)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none'

/** Bouton secondaire sur fond sombre. */
export const btnDark =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-sm font-bold text-stone-200 transition hover:border-[#C9A84C]/50 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-white/10 disabled:hover:bg-white/5'

/** Bouton secondaire sur fond clair. */
export const btnLight =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-bold text-stone-700 transition hover:border-[#C9A84C] hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-50'

/** Bouton discret (texte). */
export const btnGhost =
  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-stone-400 transition hover:bg-white/5 hover:text-white'

/** Champ clair (panneau d'édition). */
export const inputLight =
  'w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-[#C9A84C] focus:bg-white focus:ring-4 focus:ring-[#C9A84C]/15 font-medium normal-case tracking-normal'

/** Champ sur fond sombre. */
export const inputDark =
  'w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none transition placeholder:text-stone-500 focus:border-[#C9A84C] focus:ring-4 focus:ring-[#C9A84C]/15 font-medium normal-case tracking-normal'

/** Petit libellé en capitales espacées. */
export const label = 'text-[11px] font-black uppercase tracking-[0.2em] text-stone-400'

/** Carte claire. */
export const cardLight = 'rounded-3xl border border-stone-200 bg-white p-6 shadow-sm'

/** Carte sur fond sombre. */
export const cardDark = 'rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-xl'

/** Marque : « MAGIC CV » blanc italique + « PRO » or. */
export function Logo({ size = 'md', tone = 'dark' }: { size?: 'sm' | 'md' | 'xl'; tone?: 'dark' | 'light' }) {
  const text = { sm: 'text-lg', md: 'text-xl', xl: 'text-6xl xl:text-7xl' }[size]
  const mark = { sm: 'h-8 w-8 text-sm rounded-xl', md: 'h-9 w-9 text-base rounded-xl', xl: 'h-16 w-16 text-3xl rounded-2xl' }[size]
  return (
    <span className="inline-flex items-center gap-3">
      <span aria-hidden="true"
        className={`${mark} grid shrink-0 place-items-center bg-gradient-to-br from-[#C9A84C] to-[#9A7B2C] font-black italic tracking-tighter text-black shadow-[0_10px_30px_rgba(201,168,76,0.3)]`}>
        M
      </span>
      <span className={`${text} font-black italic leading-none tracking-tighter ${tone === 'dark' ? 'text-white' : 'text-stone-900'}`}>
        MAGIC CV <span className="not-italic text-[#C9A84C]">PRO</span>
      </span>
    </span>
  )
}

/** Fond noir avec halos marine et or (écrans sombres). */
export function DarkBackdrop({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative min-h-screen overflow-x-hidden bg-[#050505] text-white selection:bg-[#C9A84C]/30 ${className}`}>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-[-10%] top-[-15%] h-[45%] w-[45%] rounded-full bg-[#1B3A5C]/30 blur-[120px]" />
        <div className="absolute bottom-[-15%] right-[-10%] h-[50%] w-[50%] rounded-full bg-[#C9A84C]/10 blur-[150px]" />
      </div>
      <div className="relative">{children}</div>
    </div>
  )
}

/** Petite pastille d'état. */
export function Pill({ tone, children, role }: { tone: 'gold' | 'amber' | 'red' | 'neutral'; children: ReactNode; role?: string }) {
  const tones = {
    gold: 'border-[#C9A84C]/40 bg-[#C9A84C]/10 text-[#E5C977]',
    amber: 'border-amber-400/40 bg-amber-400/10 text-amber-200',
    red: 'border-red-500/50 bg-red-500/15 text-red-200',
    neutral: 'border-white/10 bg-white/5 text-stone-300',
  }
  return (
    <span role={role} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${tones[tone]}`}>
      {children}
    </span>
  )
}
