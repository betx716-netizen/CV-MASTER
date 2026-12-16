import { useState, type FormEvent } from 'react'
import { signIn } from './session'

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

  const input = 'w-full rounded-md border border-slate-300 px-3 py-2 text-base'
  return (
    <main className="mx-auto mt-16 max-w-sm p-6">
      <h1 className="mb-1 text-xl font-semibold text-slate-900">Connexion</h1>
      <p className="mb-4 text-sm text-slate-600">Utilisez le compte de votre cyber.</p>
      <form onSubmit={submit} className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4">
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          Email
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          Mot de passe
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
        </label>
        {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
        <button type="submit" disabled={busy}
          className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50">
          {busy ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
    </main>
  )
}
