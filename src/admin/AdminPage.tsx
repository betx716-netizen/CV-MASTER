import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAccount } from '../account/AccountContext'
import { createCyber, extendCyber, listCybers, setCyberLimit, type AdminCyber } from './adminApi'

const fmtDate = (d: string | null) => (d ? d.split('-').reverse().join('/') : 'Jamais payé')

/** Espace de Guy : liste des cybers, +1 mois après paiement Wave/Orange Money, limite IA, nouveau cyber. */
export function AdminPage({ onBack }: { onBack: () => void }) {
  const { isAdmin } = useAccount()
  const [rows, setRows] = useState<AdminCyber[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')

  const load = useCallback(async () => {
    try {
      setRows(await listCybers())
    } catch (e) {
      setMessage((e as Error).message)
    }
  }, [])
  useEffect(() => {
    if (isAdmin) void load()
  }, [isAdmin, load])

  const run = async (action: () => Promise<void>, ok: string) => {
    setBusy(true)
    setMessage(null)
    try {
      await action()
      setMessage(ok)
      await load()
      return true
    } catch (e) {
      setMessage((e as Error).message)
      return false
    } finally {
      setBusy(false)
    }
  }

  if (!isAdmin) {
    return (
      <main className="p-8">
        <p role="alert" className="text-slate-700">Accès réservé à l'administrateur</p>
        <button type="button" onClick={onBack} className="mt-4 rounded-md border border-slate-300 px-3 py-1.5 text-sm">Retour</button>
      </main>
    )
  }

  const askLimit = (c: AdminCyber) => {
    const raw = window.prompt(`Limite IA par jour pour « ${c.name} » (0 à 1000)`, String(c.daily_ai_limit))
    if (raw === null) return
    const n = Number(raw.trim())
    if (raw.trim() === '' || !Number.isInteger(n) || n < 0 || n > 1000) {
      setMessage('Limite invalide : entrez un nombre entier de 0 à 1000')
      return
    }
    void run(() => setCyberLimit(c.id, n), `Limite de « ${c.name} » réglée à ${n} par jour`)
  }

  const submitNew = async (e: FormEvent) => {
    e.preventDefault()
    if (await run(() => createCyber(name.trim(), email.trim()), `Cyber « ${name.trim()} » créé`)) {
      setName('')
      setEmail('')
      setCreating(false)
    }
  }

  return (
    <main className="mx-auto max-w-4xl p-4">
      <header className="mb-4 flex items-center gap-3">
        <button type="button" onClick={onBack} className="rounded-md border border-slate-300 px-3 py-1.5 text-sm">Retour</button>
        <h1 className="flex-1 text-xl font-semibold text-slate-900">Administration</h1>
        <button type="button" onClick={() => setCreating((v) => !v)}
          className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white">Nouveau cyber</button>
      </header>

      {creating && (
        <form onSubmit={submitNew} className="mb-4 grid gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-[1fr_1fr_auto]">
          <label className="text-sm text-slate-700">Nom du cyber
            <input value={name} onChange={(e) => setName(e.target.value)} required className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5" />
          </label>
          <label className="text-sm text-slate-700">Email de connexion
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5" />
          </label>
          <button type="submit" disabled={busy} className="self-end rounded-md bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">Créer</button>
          <p className="text-xs text-slate-500 sm:col-span-3">Créez d'abord le compte (email + mot de passe) dans Supabase, puis liez-le ici.</p>
        </form>
      )}

      {message && <p role="status" className="mb-3 rounded-md bg-slate-100 px-3 py-2 text-sm text-slate-800">{message}</p>}

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr><th className="p-2">Cyber</th><th className="p-2">Compte</th><th className="p-2">Payé jusqu'au</th><th className="p-2">IA aujourd'hui</th><th className="p-2" /></tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-t border-slate-100">
                <td className="p-2 font-medium text-slate-900">{c.name}</td>
                <td className="p-2 text-slate-600">{c.owner_email ?? '—'}</td>
                <td className="p-2">{fmtDate(c.paid_until)}</td>
                <td className="p-2">{c.used_today}/{c.daily_ai_limit}</td>
                <td className="flex justify-end gap-2 p-2">
                  <button type="button" disabled={busy} aria-label={`+1 mois pour ${c.name}`}
                    onClick={() => void run(() => extendCyber(c.id, 1), `Abonnement de « ${c.name} » prolongé d'un mois`)}
                    className="rounded-md bg-emerald-700 px-2.5 py-1 text-xs font-medium text-white disabled:opacity-50">+1 mois</button>
                  <button type="button" disabled={busy} aria-label={`Limite pour ${c.name}`} onClick={() => askLimit(c)}
                    className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium disabled:opacity-50">Limite</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="p-4 text-center text-slate-500">Aucun cyber pour le moment</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
  )
}
