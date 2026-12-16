import type { Identity } from '../domain/cv'

export function fullName(identity: Identity): string {
  return [identity.firstName, identity.lastName.toLocaleUpperCase('fr-FR')].filter(Boolean).join(' ')
}

export function Contacts({ identity }: { identity: Identity }) {
  const items = [identity.phone, identity.email, identity.city].filter(Boolean)
  if (items.length === 0) return null
  return (
    <ul className="cv-contact">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  )
}

/** Ne rend rien sans photo : aucun cadre vide. */
export function Photo({ identity }: { identity: Identity }) {
  if (!identity.photo) return null
  return <img className="cv-photo" src={identity.photo} alt="" />
}

/** En-tête standard : nom, intitulé, contact. */
export function StandardHeader({ identity, withContacts }: { identity: Identity; withContacts: boolean }) {
  return (
    <header className="cv-header">
      <h1 className="cv-name">{fullName(identity)}</h1>
      {identity.title && <p className="cv-title">{identity.title}</p>}
      {withContacts && <Contacts identity={identity} />}
    </header>
  )
}
