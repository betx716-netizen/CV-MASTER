import type { Identity } from '../domain/cv'
import type { PageChromeProps } from './types'

export function fullName(identity: Identity): string {
  return [identity.firstName, identity.lastName.toLocaleUpperCase('fr-FR')].filter(Boolean).join(' ')
}

/** Coordonnées ; chaque entrée porte une classe pour son pictogramme (dessiné en CSS, jamais en image). */
export function Contacts({ identity, website = false }: { identity: Identity; website?: boolean }) {
  const items: [string, string][] = [
    ['phone', identity.phone],
    ['email', identity.email],
    ['city', identity.city],
  ]
  if (website) items.push(['web', identity.website])
  const shown = items.filter(([, v]) => v)
  if (shown.length === 0) return null
  return (
    <ul className="cv-contact">
      {shown.map(([k, v]) => (
        <li key={k} className={`cv-contact-${k}`}>
          {v}
        </li>
      ))}
    </ul>
  )
}

/** Ne rend rien sans photo : aucun cadre vide. */
export function Photo({ identity }: { identity: Identity }) {
  if (!identity.photo) return null
  return <img className="cv-photo" src={identity.photo} alt="" />
}

/** Bandeau des pages suivantes, comme Magic CV : « Prénom Nom — Page n ». */
export function Continuation({ identity, page, total }: PageChromeProps) {
  return (
    <div className="cv-cont">
      <span className="cv-cont-name">{fullName(identity)}</span>
      <span className="cv-cont-page">
        Page {page} / {total}
      </span>
    </div>
  )
}

/** Pied de page Magic CV : site web (ou nom) et numéro de page. */
export function Footer({ identity, page, total }: PageChromeProps) {
  return (
    <div className="cv-foot">
      <span className="cv-foot-label">{identity.website || fullName(identity)}</span>
      <span className="cv-foot-page">
        Page {page} / {total}
      </span>
    </div>
  )
}

type HeaderOptions = {
  /** Place de la photo par rapport au texte (absente si l'utilisateur n'en a pas). */
  photo: 'before' | 'after' | 'none'
  /** Coordonnées sous le nom, à côté du bloc nom (Minimaliste), ou absentes. */
  contacts: 'below' | 'aside' | 'none'
  website?: boolean
  /** Encadré « site web » à droite (Compact). */
  webBox?: boolean
}

/** En-tête Magic CV : photo, prénom + NOM (le nom dans `.cv-last` pour sa couleur), intitulé, coordonnées. */
export function makeHeader(opts: HeaderOptions) {
  return function MagicHeader({ identity }: { identity: Identity }) {
    const contacts = <Contacts identity={identity} website={opts.website} />
    return (
      <header className="cv-header">
        {opts.photo === 'before' && <Photo identity={identity} />}
        <div className="cv-head-text">
          <h1 className="cv-name">
            {identity.firstName && <span className="cv-first">{identity.firstName}</span>}
            {identity.firstName && identity.lastName && ' '}
            {identity.lastName && <span className="cv-last">{identity.lastName.toLocaleUpperCase('fr-FR')}</span>}
          </h1>
          {identity.title && <p className="cv-title">{identity.title}</p>}
          {opts.contacts === 'below' && contacts}
        </div>
        {opts.contacts === 'aside' && contacts}
        {opts.photo === 'after' && <Photo identity={identity} />}
        {opts.webBox && identity.website && <p className="cv-webbox">{identity.website}</p>}
      </header>
    )
  }
}
