import { AccountBar } from '../account/UsageBadge'
import { useEffect, useState, type FormEvent } from 'react'
import { emptyCV } from '../domain/cv'
import { createClient, searchClients } from '../store/clients'
import { listVersions, saveCV } from '../store/cvs'
import type { Client } from '../store/db'

type Props = { onOpenCv: (cvId: string) => void }

const input =
  'w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-200'

/** Fichier clients : recherche par nom ou téléphone, nouveau client = nouveau CV vide ouvert dans l'éditeur. */
export function ClientsPage({ onOpenCv }: Props) {
  const [q, setQ] = useState('')
  const [clients, setClients] = useState<Client[]>([])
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
    <main className="mx-auto max-w-3xl p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-slate-900">Clients</h1>
        <span className="ml-auto"><AccountBar /></span>
        <button type="button" onClick={() => setCreating(true)}
          className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800">
          + Nouveau client
        </button>
      </div>

      {creating && (
        <form onSubmit={create} className="mb-4 flex items-end gap-2 rounded-lg border border-slate-200 bg-white p-4">
          <label className="flex flex-1 flex-col gap-1 text-xs font-medium text-slate-600">
            Nom complet
            <input autoFocus required value={fullName} onChange={(e) => setFullName(e.target.value)} className={input} />
          </label>
          <label className="flex flex-1 flex-col gap-1 text-xs font-medium text-slate-600">
            Téléphone
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={input} />
          </label>
          <button type="submit" className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800">
            Créer et ouvrir le CV
          </button>
          <button type="button" onClick={() => setCreating(false)} className="rounded-md px-3 py-2 text-sm text-slate-600 hover:bg-slate-100">
            Annuler
          </button>
        </form>
      )}

      <input type="search" aria-label="Rechercher un client" placeholder="Rechercher par nom ou téléphone"
        value={q} onChange={(e) => setQ(e.target.value)} className={`${input} mb-3`} />

      {clients.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">
          {q ? 'Aucun client trouvé.' : 'Aucun client pour le moment. Cliquez sur « Nouveau client ».'}
        </p>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
          {clients.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => void open(c)}
                className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-slate-50">
                <span className="font-medium text-slate-900">{c.fullName}</span>
                <span className="text-sm text-slate-500">{c.phone}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
