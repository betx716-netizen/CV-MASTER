import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAccount } from '../account/AccountContext'
import { ArrowLeft, CalendarPlus, Gauge, Plus, Shield } from 'lucide-react'
import { DarkBackdrop, Logo, btnDark, btnGold, inputDark, label } from '../ui/brand'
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
      <DarkBackdrop>
        <main className="grid min-h-screen place-items-center p-8 text-center">
          <div>
            <Shield size={36} className="mx-auto text-[#C9A84C]" aria-hidden="true" />
            <p role="alert" className="mt-4 text-lg font-bold text-stone-200">Accès réservé à l'administrateur</p>
            <button type="button" onClick={onBack} className={`${btnDark} mt-6`}>Retour</button>
          </div>
        </main>
      </DarkBackdrop>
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

  const today = new Date().toISOString().slice(0, 10)
  const active = rows.filter((c) => c.paid_until && c.paid_until >= today).length
  return (
    <DarkBackdrop>
    <header className="border-b border-white/5 bg-[#050505]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-6 py-3.5">
        <button type="button" onClick={onBack} className={btnDark}><ArrowLeft size={16} aria-hidden="true" />Retour</button>
        <Logo size="sm" />
      </div>
    </header>
    <main className="mx-auto max-w-6xl px-6 pb-16 pt-8">
      <div className="mb-6 flex flex-wrap items-end gap-4">
        <div>
          <p className={label}>Espace fournisseur</p>
          <h1 className="mt-1 text-4xl font-black italic tracking-tighter text-white">Administration</h1>
        </div>
        <dl className="ml-auto flex gap-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5">
            <dt className="text-[10px] font-black uppercase tracking-[0.2em] text-stone-400">Cybers</dt>
            <dd className="text-xl font-black text-white">{rows.length}</dd>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5">
            <dt className="text-[10px] font-black uppercase tracking-[0.2em] text-stone-400">Abonnements actifs</dt>
            <dd className="text-xl font-black text-[#C9A84C]">{active}</dd>
          </div>
        </dl>
        <button type="button" onClick={() => setCreating((v) => !v)} className={`${btnGold} py-3.5`}>
          <Plus size={18} strokeWidth={3} aria-hidden="true" />Nouveau cyber
        </button>
      </div>

      {creating && (
        <form onSubmit={submitNew} className="mb-6 grid gap-4 rounded-3xl border border-[#C9A84C]/30 bg-gradient-to-br from-[#C9A84C]/10 to-transparent p-5 sm:grid-cols-[1fr_1fr_auto]">
          <label className="flex flex-col gap-2"><span className={label}>Nom du cyber</span>
            <input value={name} onChange={(e) => setName(e.target.value)} required className={inputDark} />
          </label>
          <label className="flex flex-col gap-2"><span className={label}>E-mail de connexion</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className={inputDark} />
          </label>
          <button type="submit" disabled={busy} className={`${btnGold} self-end py-3`}>Créer</button>
          <p className="text-xs text-stone-400 sm:col-span-3">Créez d'abord le compte (e-mail + mot de passe) dans Supabase, puis liez-le ici.</p>
        </form>
      )}

      {message && <p role="status" className="mb-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-stone-200">{message}</p>}

      <div className="overflow-x-auto rounded-3xl border border-white/10 bg-white/[0.03]">
        <table className="w-full text-left text-sm">
          <thead className="text-[10px] font-black uppercase tracking-[0.2em] text-stone-400">
            <tr><th className="px-5 py-4">Cyber</th><th className="px-5 py-4">Compte</th><th className="px-5 py-4">Payé jusqu'au</th><th className="px-5 py-4">IA aujourd'hui</th><th className="px-5 py-4" /></tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const ok = !!c.paid_until && c.paid_until >= today
              const pct = c.daily_ai_limit > 0 ? Math.min(100, (c.used_today / c.daily_ai_limit) * 100) : 0
              return (
              <tr key={c.id} className="border-t border-white/5 transition hover:bg-white/[0.03]">
                <td className="px-5 py-3.5 font-bold text-white">{c.name}</td>
                <td className="px-5 py-3.5 text-stone-400">{c.owner_email ?? '—'}</td>
                <td className="px-5 py-3.5">
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${ok ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' : 'border-red-500/40 bg-red-500/10 text-red-300'}`}>
                    <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${ok ? 'bg-emerald-400' : 'bg-red-500'}`} />{fmtDate(c.paid_until)}
                  </span>
                </td>
                <td className="px-5 py-3.5">
                  <span className="flex items-center gap-2 text-stone-300">
                    <span aria-hidden="true" className="block h-1.5 w-16 overflow-hidden rounded-full bg-white/10"><span className="block h-full bg-gradient-to-r from-[#9A7B2C] to-[#E5C977]" style={{ width: `${pct}%` }} /></span>
                    {c.used_today}/{c.daily_ai_limit}
                  </span>
                </td>
                <td className="px-5 py-3.5">
                  <span className="flex justify-end gap-2">
                  <button type="button" disabled={busy} aria-label={`+1 mois pour ${c.name}`}
                    onClick={() => void run(() => extendCyber(c.id, 1), `Abonnement de « ${c.name} » prolongé d'un mois`)}
                    className={`${btnGold} px-3 py-1.5 text-xs`}><CalendarPlus size={14} aria-hidden="true" />+1 mois</button>
                  <button type="button" disabled={busy} aria-label={`Limite pour ${c.name}`} onClick={() => askLimit(c)}
                    className={`${btnDark} px-3 py-1.5 text-xs`}><Gauge size={14} aria-hidden="true" />Limite</button>
                  </span>
                </td>
              </tr>
              )
            })}
            {rows.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-stone-400">Aucun cyber pour le moment</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
    </DarkBackdrop>
  )
}
