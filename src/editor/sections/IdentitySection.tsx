import { lazy, Suspense, useRef, useState } from 'react'
import type { Identity } from '../../domain/cv'
const CropModal = lazy(() => import('../CropModal'))
import { Field, Section } from './Field'

export function IdentitySection({ value, onChange }: { value: Identity; onChange: (v: Identity) => void }) {
  const set = (k: keyof Identity) => (v: string) => onChange({ ...value, [k]: v })
  const fileRef = useRef<HTMLInputElement>(null)
  const [crop, setCrop] = useState<Blob | string | null>(null)
  // Image d'origine choisie pendant cette session (non stockée) : permet de recadrer sans perte.
  const original = useRef<Blob | null>(null)

  const pick = (file: File | undefined) => {
    if (!file) return
    original.current = file
    setCrop(file)
  }

  return (
    <Section id="identite" title="Identité">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Prénom" path="identity.firstName" value={value.firstName} onChange={set('firstName')} />
        <Field label="Nom" path="identity.lastName" value={value.lastName} onChange={set('lastName')} />
        <Field label="Poste recherché" path="identity.title" value={value.title} onChange={set('title')} placeholder="Ex. : Comptable" className="col-span-2" />
        <Field label="Téléphone" type="tel" path="identity.phone" value={value.phone} onChange={set('phone')} />
        <Field label="E-mail" type="email" path="identity.email" value={value.email} onChange={set('email')} />
        <Field label="Ville" path="identity.city" value={value.city} onChange={set('city')} />
        <Field label="Site web / LinkedIn" path="identity.website" value={value.website} onChange={set('website')} placeholder="linkedin.com/in/…" />
        <div className="col-span-2 flex items-center gap-3">
          {value.photo && <img src={value.photo} alt="Photo du CV" className="h-14 w-14 rounded-2xl ring-2 ring-[#C9A84C]/40 object-cover" />}
          <input ref={fileRef} type="file" accept="image/*" aria-label="Choisir une photo" className="hidden"
            onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
          <button type="button" onClick={() => fileRef.current?.click()}
            className="rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-bold text-stone-700 transition hover:border-[#C9A84C]">
            {value.photo ? 'Changer la photo' : 'Ajouter une photo'}
          </button>
          {value.photo && (
            <button type="button" onClick={() => setCrop(original.current ?? value.photo)}
              className="rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-bold text-stone-700 transition hover:border-[#C9A84C]">
              Recadrer
            </button>
          )}
          {value.photo && (
            <button type="button" onClick={() => { original.current = null; onChange({ ...value, photo: null }) }}
              className="rounded-md px-3 py-1.5 text-sm text-red-700 hover:bg-red-50">
              Retirer
            </button>
          )}
        </div>
      </div>
      {crop && (
        <Suspense fallback={null}>
          <CropModal source={crop} onCancel={() => setCrop(null)}
            onConfirm={(photo) => { onChange({ ...value, photo }); setCrop(null) }} />
        </Suspense>
      )}
    </Section>
  )
}
