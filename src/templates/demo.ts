import type { CV } from '../domain/cv'
import { DEFAULT_ACCENT_COLOR, DEFAULT_TEMPLATE_ID } from '../domain/cv'

/** CV de démonstration (profil ivoirien réaliste) pour l'aperçu des modèles et les tests e2e. */
export const demoCV: CV = {
  id: 'demo-cv',
  clientId: 'demo-client',
  version: 1,
  parentId: null,
  label: 'Version 1',
  templateId: DEFAULT_TEMPLATE_ID,
  accentColor: DEFAULT_ACCENT_COLOR,
  paperSize: 'A4',
  fontScale: 1,
  identity: {
    firstName: 'Aya Christelle',
    lastName: 'Kouassi',
    title: 'Assistante en transit et dédouanement',
    phone: '+225 07 08 12 34 56',
    email: 'aya.kouassi@gmail.com',
    city: 'Abidjan, Cocody',
    photo: null,
    website: 'aya-kouassi.ci',
  },
  profile:
    "Assistante transit avec trois ans d'expérience au Port autonome d'Abidjan. Habituée au suivi des " +
    'conteneurs, à la préparation des déclarations en douane et à la relation avec les importateurs. ' +
    'Rigoureuse, organisée et à l’aise avec les outils informatiques.',
  experiences: [
    {
      id: 'e1',
      role: 'Assistante transit',
      company: 'Ivoire Transit Services',
      city: 'Treichville',
      start: '03/2023',
      end: null,
      bullets: [
        'Préparation et suivi de 40 dossiers d’import par mois (B/L, factures, listes de colisage)',
        'Saisie des déclarations dans le système douanier et suivi des bons à enlever',
        'Relances clients et transporteurs pour respecter les délais de franchise',
      ],
    },
    {
      id: 'e2',
      role: 'Agente de saisie et d’archivage',
      company: 'Société Ivoirienne de Manutention',
      city: 'Vridi',
      start: '01/2022',
      end: '02/2023',
      bullets: [
        'Classement et numérisation des documents d’expédition',
        'Mise à jour quotidienne du tableau de suivi des conteneurs sur Excel',
      ],
    },
    {
      id: 'e3',
      role: 'Stagiaire commerciale',
      company: 'Orange Côte d’Ivoire',
      city: 'Plateau',
      start: '06/2021',
      end: '11/2021',
      bullets: ['Accueil et conseil de la clientèle en agence', 'Vente de forfaits et suivi des réclamations'],
    },
  ],
  education: [
    { id: 'f1', degree: 'Licence professionnelle en Commerce international', school: 'Université Félix Houphouët-Boigny, Abidjan', year: '2022' },
    { id: 'f2', degree: 'BTS Gestion commerciale', school: 'Institut Universitaire d’Abidjan', year: '2020' },
  ],
  itTools: ['Word', 'Excel', 'SYDAM World', 'Outlook'],
  softSkills: ['Rigueur', 'Sens de l’organisation', 'Travail en équipe'],
  skills: ['Procédures douanières', 'Suivi des conteneurs', 'Incoterms 2020', 'Excel et Word', 'Relation client', 'Classement et archivage'],
  languages: [
    { name: 'Français', level: 'langue maternelle' },
    { name: 'Anglais', level: 'intermédiaire (B1)' },
    { name: 'Baoulé', level: 'courant' },
  ],
  interests: ['Lecture', 'Bénévolat associatif', 'Football'],
  createdAt: '2026-12-16T09:00:00.000Z',
  updatedAt: '2026-12-16T09:00:00.000Z',
}
