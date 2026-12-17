// Page de test : rend le CV de démonstration avec le modèle passé en paramètre (?template=…&photo=1&long=1).
import { createRoot } from 'react-dom/client'
import { CvDocument } from '../src/templates/CvDocument'
import { ShareMenu } from '../src/export/ShareMenu'
import { demoCV } from '../src/templates/demo'

const params = new URLSearchParams(location.search)
const photo =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'><rect width='10' height='10' fill='%23999'/></svg>"
const long = params.get('long') === '1'
const cv: typeof demoCV = {
  ...demoCV,
  templateId: params.get('template') ?? demoCV.templateId,
  identity: { ...demoCV.identity, photo: params.get('photo') === '1' ? photo : null },
  experiences: long
    ? Array.from({ length: 15 }, (_, i) => ({ ...demoCV.experiences[i % 3], id: `x${i}` }))
    : demoCV.experiences,
}
if (params.get('paper') === 'A3') cv.paperSize = 'A3'
if (params.get('huge') === '1') {
  cv.skills = Array.from({ length: 45 }, (_, i) => `Compétence métier ${i + 1}`)
  cv.languages = Array.from({ length: 8 }, (_, i) => ({ name: `Langue ${i + 1}`, level: 'courant' }))
  cv.interests = Array.from({ length: 12 }, (_, i) => `Loisir ${i + 1}`)
  cv.itTools = Array.from({ length: 14 }, (_, i) => `Logiciel ${i + 1}`)
  cv.softSkills = Array.from({ length: 10 }, (_, i) => `Qualité ${i + 1}`)
}
if (params.get('bigexp') === '1') {
  cv.experiences = [
    { ...demoCV.experiences[0], bullets: Array.from({ length: 70 }, (_, i) => `Mission détaillée numéro ${i + 1}`) },
  ]
}
// Cas d'équilibrage des colonnes : short (1 expérience), medium (expériences nombreuses), skills (listes longues).
const kase = params.get('case')
if (kase === 'short') cv.experiences = demoCV.experiences.slice(0, 1)
if (kase === 'medium') {
  cv.experiences = Array.from({ length: 6 }, (_, i) => ({
    ...demoCV.experiences[i % 3],
    id: `m${i}`,
    bullets: [...demoCV.experiences[0].bullets, 'Coordination avec les transitaires et les compagnies maritimes'],
  }))
}
if (kase === 'skills') {
  cv.experiences = demoCV.experiences.slice(0, 2)
  cv.skills = Array.from({ length: 30 }, (_, i) => `Compétence métier ${i + 1}`)
  cv.itTools = Array.from({ length: 12 }, (_, i) => `Logiciel ${i + 1}`)
  cv.softSkills = Array.from({ length: 10 }, (_, i) => `Qualité ${i + 1}`)
  cv.languages = Array.from({ length: 6 }, (_, i) => ({ name: `Langue ${i + 1}`, level: 'courant' }))
  cv.interests = Array.from({ length: 8 }, (_, i) => `Loisir ${i + 1}`)
}
createRoot(document.getElementById('root')!).render(
  <>
    {params.get('share') === '1' && <ShareMenu cv={cv} disabled={false} />}
    <CvDocument cv={cv} fitOnePage={params.get('fit') === '1'} />
  </>,
)
