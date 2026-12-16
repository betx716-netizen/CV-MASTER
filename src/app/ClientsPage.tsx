import { AccountBar } from '../account/UsageBadge'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ChevronRight, FileText, Phone, Plus, Search, UserPlus, Users } from 'lucide-react'
import { emptyCV, migrateTemplateId } from '../domain/cv'
import { createClient, searchClients } from '../store/clients'
import { listCvSummaries, listVersions, saveCV, type CvSummary } from '../store/cvs'
import { db, type Client } from '../store/db'
import { getTemplate } from '../templates'
import { DarkBackdrop, Logo, btnDark, btnGold, inputDark, label } from '../ui/brand'

type Props = { onOpenCv: (cvId: string) => void }

const templateName = (id?: string) => (id ? getTemplate(migrateTemplateId(id)).meta.name : undefined)
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
const initials = (name: string) => name.split(/\s+/u).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('')

/** Tableau de bord du cyber : recherche par nom ou téléphone, nouveau client = nouveau CV vide ouvert dans l'éditeur. */
export function ClientsPage({ onOpenCv }: Props) {
  const [q, setQ] = useState('')
  const [clients, setClients] = useState<Client[]>([])
  const [cvs, setCvs] = useState<CvSummary[]>([])
  const [total, setTotal] = useState(0)
  const [creating, setCreating] = useState(false)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')

  useEffect(() => {
    let alive = true
    searchClients(q).then((r) => alive && setClients(r))
    return () => {
      alive = false
    }
  }, [q])

  useEffect(() => {
    let alive = true
    void listCvSummaries().then((all) => alive && setCvs(all))
    void db.clients.count().then((n) => alive && setTotal(n))
    return () => {
      alive = false
    }
  }, [])

  /** Dernière version de chaque client (date et modèle affichés sur sa carte). */
  const latestByClient = useMemo(() => {
    const m = new Map<string, CvSummary>()
    for (const cv of cvs) {
      const cur = m.get(cv.clientId)
      if (!cur || cv.updatedAt > cur.updatedAt) m.set(cv.clientId, cv)
    }
    return m
  }, [cvs])
  const month = new Date().toISOString().slice(0, 7)
  const cvsThisMonth = cvs.filter((cv) => cv.updatedAt.slice(0, 7) === month).length

  const open = async (c: Client) => {
    const versions = await listVersions(c.id)
    const latest = versions.at(-1)
    if (latest) return onOpenCv(latest.id)
    const cv = emptyCV(c.id)
    await saveCV(cv)
    onOpenCv(cv.id)
  }

  const create = async (e: FormEvent) => {
    e.preventDefault()
    const name = fullName.trim()
    if (!name) return
    const client = await createClient({ fullName: name, phone: phone.trim() })
    const cv = emptyCV(client.id)
    const [firstName, ...rest] = name.split(/\s+/u)
    cv.identity = { ...cv.identity, firstName, lastName: rest.join(' '), phone: phone.trim() }
    await saveCV(cv)
    onOpenCv(cv.id)
  }

  return (
    <DarkBackdrop>
      <header className="sticky top-0 z-30 border-b border-white/5 bg-[#050505]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-6 py-3.5">
          <Logo size="sm" />
          <span className="ml-auto"><AccountBar /></span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-16 pt-8">
        <div className="flex flex-wrap items-end gap-6">
          <div>
            <p className={label}>Tableau de bord</p>
            <h1 className="mt-1 text-4xl font-black italic tracking-tighter text-white">Clients</h1>
          </div>
          <dl className="ml-auto flex gap-3">
            <Kpi icon={<Users size={16} />} name="Clients" value={total} />
            <Kpi icon={<FileText size={16} />} name="CV ce mois" value={cvsThisMonth} />
          </dl>
          <button type="button" onClick={() => setCreating(true)} className={`${btnGold} px-6 py-3.5 text-base`}>
            <Plus size={20} strokeWidth={3} aria-hidden="true" />Nouveau client
          </button>
        </div>

        {creating && (
          <form onSubmit={create}
            className="mt-6 flex items-end gap-3 rounded-3xl border border-[#C9A84C]/30 bg-gradient-to-br from-[#C9A84C]/10 to-transparent p-5">
            <UserPlus size={22} className="mb-3 shrink-0 text-[#C9A84C]" aria-hidden="true" />
            <label className="flex flex-1 flex-col gap-2">
              <span className={label}>Nom complet</span>
              <input autoFocus required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Ex. Awa Koné" className={inputDark} />
            </label>
            <label className="flex flex-1 flex-col gap-2">
              <span className={label}>Téléphone</span>
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="07 00 00 00 00" className={inputDark} />
            </label>
            <button type="submit" className={`${btnGold} py-3`}>Créer et ouvrir le CV</button>
            <button type="button" onClick={() => setCreating(false)} className={`${btnDark} py-3`}>Annuler</button>
          </form>
        )}

        <div className="relative mt-8">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" aria-hidden="true" />
          <input type="search" aria-label="Rechercher un client" placeholder="Rechercher par nom ou téléphone"
            value={q} onChange={(e) => setQ(e.target.value)} className={`${inputDark} pl-11`} />
        </div>

        {clients.length === 0 ? (
          q ? (
            <p className="py-16 text-center text-sm text-stone-400">Aucun client trouvé.</p>
          ) : (
            <div className="mt-6 flex flex-col items-center rounded-3xl border border-dashed border-white/15 px-6 py-16 text-center">
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-[#C9A84C] to-[#9A7B2C] text-black shadow-[0_20px_50px_rgba(201,168,76,0.25)]">
                <UserPlus size={28} aria-hidden="true" />
              </span>
              <h2 className="mt-6 text-2xl font-black italic tracking-tighter text-white">Votre premier client vous attend</h2>
              <p className="mt-2 max-w-md text-sm text-stone-400">Aucun client pour le moment. Cliquez sur « Nouveau client » : nom, téléphone, et le CV s'ouvre aussitôt.</p>
              <button type="button" onClick={() => setCreating(true)} className={`${btnDark} mt-6`}>
                <Plus size={16} aria-hidden="true" />Créer le premier client
              </button>
            </div>
          )
        ) : (
          <ul className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-3">
            {clients.map((c) => {
              const cv = latestByClient.get(c.id)
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => void open(c)}
                    className="group flex w-full items-center gap-4 rounded-3xl border border-white/10 bg-white/[0.04] p-4 text-left transition hover:-translate-y-0.5 hover:border-[#C9A84C]/50 hover:bg-white/[0.07]">
                    <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#1B3A5C] to-black text-sm font-black text-[#C9A84C] ring-1 ring-white/10">
                      {initials(c.fullName)}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="truncate font-bold text-white">{c.fullName}</span>
                      <span className="flex items-center gap-1.5 text-sm text-stone-400">
                        {c.phone && <><Phone size={12} aria-hidden="true" />{c.phone}</>}
                      </span>
                      <span className="flex items-center gap-2 text-[11px] text-stone-400">
                        Modifié le {fmtDate(cv?.updatedAt ?? c.updatedAt)}
                        {templateName(cv?.templateId) && (
                          <span className="rounded-full border border-[#C9A84C]/30 px-2 py-px font-bold uppercase tracking-wider text-[#C9A84C]">
                            {templateName(cv?.templateId)}
                          </span>
                        )}
                      </span>
                    </span>
                    <ChevronRight size={18} className="shrink-0 text-stone-600 transition group-hover:translate-x-0.5 group-hover:text-[#C9A84C]" aria-hidden="true" />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </main>
    </DarkBackdrop>
  )
}

function Kpi({ icon, name, value }: { icon: React.ReactNode; name: string; value: number }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5">
      <span className="text-[#C9A84C]" aria-hidden="true">{icon}</span>
      <div>
        <dt className="text-[10px] font-black uppercase tracking-[0.2em] text-stone-400">{name}</dt>
        <dd className="text-xl font-black leading-tight text-white">{value}</dd>
      </div>
    </div>
  )
}
