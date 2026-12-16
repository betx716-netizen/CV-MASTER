import type { Identity } from '../../domain/cv'
import { Field, Section } from './Field'

export function IdentitySection({ value, onChange }: { value: Identity; onChange: (v: Identity) => void }) {
  const set = (k: keyof Identity) => (v: string) => onChange({ ...value, [k]: v })
  return (
    <Section id="identite" title="Identité">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Prénom" path="identity.firstName" value={value.firstName} onChange={set('firstName')} />
        <Field label="Nom" path="identity.lastName" value={value.lastName} onChange={set('lastName')} />
        <Field label="Poste recherché" path="identity.title" value={value.title} onChange={set('title')} placeholder="Ex. : Comptable" className="col-span-2" />
        <Field label="Téléphone" type="tel" path="identity.phone" value={value.phone} onChange={set('phone')} />
        <Field label="E-mail" type="email" path="identity.email" value={value.email} onChange={set('email')} />
        <Field label="Ville" path="identity.city" value={value.city} onChange={set('city')} className="col-span-2" />
      </div>
    </Section>
  )
}
