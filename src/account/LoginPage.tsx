import { useState, type FormEvent } from 'react'
import { ArrowRight, FileCheck2, Printer, Sparkles, WifiOff } from 'lucide-react'
import { signIn } from './session'
import { DarkBackdrop, Logo, btnGold, inputDark, label } from '../ui/brand'

const POINTS = [
  { icon: Sparkles, text: "L'IA rédige et corrige le CV de votre client" },
  { icon: FileCheck2, text: '8 modèles professionnels compatibles ATS' },
  { icon: WifiOff, text: 'Fonctionne même sans connexion' },
  { icon: Printer, text: 'Impression et PDF en un clic' },
]

/** Connexion du compte du cyber (email + mot de passe). La session reste en place sur ce poste. */
export function LoginPage({ onLoggedIn, notice }: { onLoggedIn: () => void; notice?: string | null }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(notice ?? null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const err = await signIn(email, password)
    setError(err)
    setBusy(false)
    if (!err) onLoggedIn()
  }

  return (
    <DarkBackdrop>
      <main className="mx-auto grid min-h-screen max-w-6xl items-center gap-12 px-8 py-10 lg:grid-cols-[1.2fr_1fr]">
        <section>
          <Logo size="sm" />
          <h1 className="mt-10 bg-gradient-to-b from-white to-stone-500 bg-clip-text text-5xl font-black italic leading-[0.95] tracking-tighter text-transparent xl:text-6xl">
            Des CV professionnels<br />en 5 minutes<br /><span className="not-italic text-[#C9A84C]">pour vos clients.</span>
          </h1>
          <p className="mt-6 max-w-md text-xs font-black uppercase leading-relaxed tracking-[0.3em] text-stone-400">
            L'outil des cyber cafés · Intelligence artificielle · Impression immédiate
          </p>
          <ul className="mt-10 grid max-w-lg grid-cols-2 gap-3">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 text-sm text-stone-300">
                <Icon size={18} className="mt-0.5 shrink-0 text-[#C9A84C]" aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-8 shadow-[0_30px_80px_rgba(0,0,0,0.6)] backdrop-blur-2xl">
          <p className={label}>Espace cyber</p>
          <h2 className="mt-2 text-3xl font-black italic tracking-tighter text-white">Connexion</h2>
          <p className="mt-1 text-sm text-stone-400">Utilisez le compte de votre cyber.</p>
          <form onSubmit={submit} className="mt-7 flex flex-col gap-4">
            <label className="flex flex-col gap-2">
              <span className={label}>E-mail</span>
              <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="cyber@exemple.ci" className={inputDark} />
            </label>
            <label className="flex flex-col gap-2">
              <span className={label}>Mot de passe</span>
              <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••" className={inputDark} />
            </label>
            {error && (
              <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm font-medium text-red-200">{error}</p>
            )}
            <button type="submit" disabled={busy} className={`${btnGold} mt-2 py-3.5 text-base`}>
              {busy ? 'Connexion…' : 'Se connecter'}
              {!busy && <ArrowRight size={18} aria-hidden="true" />}
            </button>
          </form>
          <p className="mt-6 text-center text-xs text-stone-400">Pas encore de compte ? Contactez votre fournisseur Magic CV Pro.</p>
        </section>
      </main>
    </DarkBackdrop>
  )
}
