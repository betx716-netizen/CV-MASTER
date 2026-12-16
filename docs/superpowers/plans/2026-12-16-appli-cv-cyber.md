# Appli CV Cyber — Plan de construction

> **Pour les agents :** SOUS-COMPÉTENCE REQUISE : superpowers:subagent-driven-development ou superpowers:executing-plans, tâche par tâche. Les étapes utilisent des cases `- [ ]`.

**Objectif :** une appli web installable (PWA) qui permet à un opérateur de cyber café de produire un CV pro, compatible ATS, en moins de 5 minutes, en ligne ou hors ligne, avec un abonnement par cyber et une limite IA journalière.

**Architecture :** front React/TS en PWA. Toutes les données de travail (clients, CV, versions, file d'attente IA) sont stockées localement dans IndexedDB et synchronisées avec Supabase quand il y a du réseau. Le rendu du CV est en HTML A4, avec un moteur de pagination maison, imprimé ou exporté en PDF texte par le navigateur. L'IA (Gemini) passe uniquement par une fonction serveur Supabase qui vérifie l'abonnement et décompte la limite journalière.

**Stack :** Vite, React 18, TypeScript strict, Tailwind, Vitest + Testing Library, Playwright (e2e/impression), Zod, Dexie (IndexedDB), vite-plugin-pwa (Workbox), Supabase (Auth, Postgres, Edge Functions Deno), Gemini API, mammoth (lecture .docx), pdfjs-dist (lecture .pdf), Web Speech API (dictée).

**Spec :** `/home/claude/2026-12-16-appli-cv-cyber-design.md`

**Note :** le code de Magic CV AI n'est pas dans cet espace de travail. Le plan part d'un dépôt neuf `cv-cyber/`. Si Guy fournit le dépôt Magic CV AI, la tâche 1 le reprend comme base et garde ces noms de fichiers.

## Contraintes globales

- Interface et CV en français.
- Format A4 (210 × 297 mm). Rendu identique à l'écran, à l'impression et en PDF.
- PDF en vrai texte sélectionnable, jamais d'image du CV.
- Titres de rubriques standards : « Profil », « Expérience professionnelle », « Formation », « Compétences », « Langues », « Centres d'intérêt ».
- Ouverture de l'appli en moins de 2 s sur un PC modeste (bundle initial ≤ 250 Ko gzip).
- La clé Gemini n'existe que côté serveur (secret de l'Edge Function).
- Limite IA par cyber et par jour, partagée entre les postes, remise à zéro à minuit heure d'Abidjan (UTC+0). Valeur par défaut : 30, réglable par l'admin.
- Seules les actions IA sont limitées. Saisie, modèles, impression, PDF et fichier clients sont illimités.
- Limite atteinte ou hors ligne : jamais de blocage. Message « IA épuisée pour aujourd'hui, reprise demain » ou mise en file d'attente.
- Abonnement valable hors ligne pendant 3 jours de grâce après la dernière vérification réussie.
- L'IA ne doit jamais inventer d'expérience, de diplôme ou de compétence.
- Au moins 8 modèles au lancement, dont au moins 3 sur une colonne avec le badge « Compatible ATS ». Tous lisibles imprimés en noir et blanc.

## Points d'attention (non couverts par la spec, à tester)

1. **CV très long** (15 expériences, 3 pages et plus) : aucune rubrique coupée entre son titre et son premier élément, aucune page vide. Test dans la tâche 3.
2. **Réponse IA invalide** (JSON cassé, champs manquants, texte inventé hors source) : l'appli garde la saisie de l'opérateur et affiche « L'IA n'a pas compris, vérifiez le texte ». Aucune donnée n'est écrasée. Test dans la tâche 8.
3. **Deux postes qui lancent une action IA en même temps sur la dernière unité du quota** : une seule passe, l'autre reçoit « épuisé ». Test dans la tâche 7.
4. **Horloge du PC modifiée pour prolonger la grâce hors ligne** : la grâce se calcule sur la dernière date serveur reçue, et une heure locale antérieure à cette date est traitée comme expirée. Test dans la tâche 11.
5. **Caractères spéciaux et absence de photo** (accents, apostrophes, emojis collés depuis WhatsApp, champ photo vide) : rendu propre, emojis retirés du CV, le modèle avec photo affiche une mise en page sans trou. Tests dans les tâches 1 et 4.

---

### Tâche 1 : Projet et modèle de données du CV

**Fichiers :**
- Créer : `cv-cyber/` (Vite React TS, Tailwind, Vitest, Playwright), `src/domain/cv.ts`, `src/domain/sanitize.ts`
- Test : `src/domain/cv.test.ts`, `src/domain/sanitize.test.ts`

**Interfaces :**
- Produit :
  - `type CV = { id: string; clientId: string; version: number; parentId: string | null; label: string; templateId: string; accentColor: string; identity: Identity; profile: string; experiences: Experience[]; education: Education[]; skills: string[]; languages: Language[]; interests: string[]; createdAt: string; updatedAt: string }`
  - `Identity = { firstName; lastName; title; phone; email; city; photo: string | null }` ; `Experience = { id; role; company; city; start; end | null; bullets: string[] }` ; `Education = { id; degree; school; year }` ; `Language = { name; level }`
  - `cvSchema: z.ZodType<CV>`, `emptyCV(clientId: string): CV`
  - `cleanText(s: string): string` (retire emojis et caractères de contrôle, garde les accents, normalise les espaces)

- [ ] Étape 1 : initialiser le projet (`npm create vite@latest cv-cyber -- --template react-ts`, ajouter tailwind, vitest, zod, @playwright/test), `git init`, premier commit.
- [ ] Étape 2 : tests : `emptyCV("c1")` passe `cvSchema` ; un CV sans `identity.lastName` échoue ; `cleanText("Développeur 🔥  web\u0007")` vaut `"Développeur web"` ; `cleanText("L'été")` vaut `"L'été"`.
- [ ] Étape 3 : `npx vitest run src/domain` → ÉCHEC.
- [ ] Étape 4 : implémenter `cv.ts` et `sanitize.ts`.
- [ ] Étape 5 : `npx vitest run src/domain` → OK. Commit `feat: modèle CV`.

### Tâche 2 : Stockage local (clients, CV, versions, file IA)

**Fichiers :** Créer `src/store/db.ts`, `src/store/clients.ts`, `src/store/cvs.ts` · Test : `src/store/*.test.ts` (avec `fake-indexeddb`)

**Interfaces :**
- Consomme : `CV`, `emptyCV`
- Produit :
  - `type Client = { id; fullName; phone; createdAt; updatedAt }`
  - `type AiJob = { id; kind: AiAction; payload: unknown; cvId: string; status: "pending" | "done" | "failed"; createdAt }`
  - `db: Dexie` avec les tables `clients`, `cvs`, `aiJobs`, `meta`
  - `searchClients(q: string): Promise<Client[]>` (nom ou téléphone, insensible aux accents)
  - `saveCV(cv: CV): Promise<void>` ; `getCV(id)` ; `listVersions(clientId): Promise<CV[]>` ; `createVersion(from: CV, label: string): Promise<CV>` (nouvel id, `version+1`, `parentId = from.id`, l'original reste inchangé)

- [ ] Étape 1 : tests : `searchClients("kone")` trouve « Koné Awa » ; `createVersion` laisse l'original identique en base et la nouvelle version a `parentId` égal à l'id de l'original.
- [ ] Étape 2 : lancer → ÉCHEC. Étape 3 : implémenter. Étape 4 : lancer → OK. Étape 5 : commit.

### Tâche 3 : Moteur de pagination A4

**Fichiers :** Créer `src/render/paginate.ts` · Test : `src/render/paginate.test.ts`

**Interfaces :**
- Produit :
  - `type Block = { id: string; sectionId: string; height: number; isSectionTitle: boolean }`
  - `paginate(blocks: Block[], pageHeight: number): Block[][]`
  - `fitScale(blocks: Block[], pageHeight: number, minScale = 0.85): number | null` (échelle ≤ 1 pour tenir sur une page, `null` si impossible au-dessus de `minScale`)

Règles : un bloc n'est jamais coupé ; un titre de rubrique reste sur la même page que son premier élément ; aucune page vide en sortie. Les hauteurs viennent d'une mesure DOM (dans la tâche 4), ici elles sont injectées.

- [ ] Étape 1 : tests : 3 blocs de 100 sur une page de 250 → 2 pages ; un titre en bas de page passe sur la page suivante avec son élément ; 15 expériences de 120 sur une page de 1000 → aucune page vide, aucun titre isolé (point d'attention 1) ; `fitScale` d'un total de 1100 sur 1000 → environ 0,909 ; d'un total de 2000 → `null`.
- [ ] Étape 2 : ÉCHEC → implémenter → OK → commit.

### Tâche 4 : Modèles de CV et règles ATS

**Fichiers :** Créer `src/templates/index.ts`, `src/templates/<nom>.tsx` (8 modèles), `src/templates/CvDocument.tsx`, `src/templates/print.css`, `src/templates/ats.ts` · Test : `src/templates/ats.test.ts`, `e2e/print.spec.ts`

**Interfaces :**
- Consomme : `CV`, `paginate`, `fitScale`
- Produit :
  - `type TemplateMeta = { id; name; columns: 1 | 2; hasPhoto: boolean; atsSafe: boolean }`
  - `templates: TemplateMeta[]` ; `<CvDocument cv={CV} fitOnePage={boolean} />` (mesure les blocs, pagine, rend des pages `.a4-page`)
  - `SECTION_TITLES` (les titres standards des contraintes globales)
  - `atsReadingOrder(root: HTMLElement): string[]` (ordre du texte dans le DOM)

Modèles : 3 sur une colonne avec `atsSafe: true` (Classique, Sobre, Net), 5 variés (Moderne, Bicolonne, Photo gauche, Élégant, Compact). Couleur d'accent réglable. Styles simples, peu de couleurs. Pas de texte dans des images ou des icônes. Le `print.css` fixe `@page { size: A4; margin: 0 }`.

- [ ] Étape 1 : tests : chaque modèle `atsSafe` rend un DOM où `atsReadingOrder` donne identité → profil → expérience → formation → compétences ; tous les titres font partie de `SECTION_TITLES` ; un modèle `hasPhoto` sans photo n'affiche aucun emplacement vide (point d'attention 5) ; `templates.length >= 8` et au moins 3 `atsSafe`.
- [ ] Étape 2 : e2e Playwright : `page.pdf({ format: "A4" })` sur un CV de démonstration, puis extraction du texte avec pdfjs : le nom et le premier intitulé de poste sont présents en texte.
- [ ] Étape 3 : ÉCHEC → implémenter → OK → commit.

### Tâche 5 : Éditeur rapide et aperçu en direct

**Fichiers :** Créer `src/editor/Editor.tsx`, `src/editor/sections/*.tsx`, `src/editor/shortcuts.ts`, `src/app/ClientsPage.tsx` · Test : `src/editor/Editor.test.tsx`

**Interfaces :**
- Consomme : `saveCV`, `searchClients`, `CvDocument`, `templates`
- Produit : `<Editor cvId={string} />` ; `shortcuts` : Ctrl+Entrée = ajouter un élément à la rubrique courante, Ctrl+P = imprimer, Ctrl+S = PDF, Alt+1..6 = aller à la rubrique.

Écran en deux parties : formulaire à gauche, aperçu à droite. Sauvegarde automatique 500 ms après la dernière frappe. Sélecteur de modèle en vignettes. Case « Tenir sur une page ».

- [ ] Étape 1 : tests : taper un nom met à jour l'aperçu ; Ctrl+Entrée dans Expérience ajoute une expérience vide avec le focus dedans ; après 500 ms, `getCV` renvoie la modification.
- [ ] Étape 2 : ÉCHEC → implémenter → OK → commit.

### Tâche 6 : Entretien guidé

**Fichiers :** Créer `src/interview/questions.ts`, `src/interview/Interview.tsx` · Test : `src/interview/Interview.test.tsx`

**Interfaces :**
- Consomme : `CV`, `saveCV`
- Produit : `questions: { id; ask: string; field: string; skipIf?: (cv: CV) => boolean }[]` ; `<Interview cvId onDone={() => void} />`

Une question à la fois, en langage simple (« Quel est ton dernier diplôme ? », « Tu as déjà travaillé, même un petit boulot ? »). Entrée = suivante. Les réponses brutes sont gardées. Si l'IA est disponible, un bouton « Rendre pro » lance `rephrase` (tâche 8). Sinon, le CV reste avec les réponses telles quelles.

- [ ] Étape 1 : tests : répondre « Non » à « déjà travaillé ? » saute les questions sur les expériences ; à la fin, le CV contient diplôme et école.
- [ ] Étape 2 : ÉCHEC → implémenter → OK → commit.

### Tâche 7 : Serveur Supabase : comptes, abonnements, quota IA

**Fichiers :** Créer `supabase/migrations/0001_init.sql`, `supabase/functions/ai/index.ts`, `supabase/functions/ai/quota.ts` · Test : `supabase/functions/ai/quota.test.ts` (Deno), `supabase/tests/quota.sql` (pgTAP)

**Interfaces :**
- Produit :
  - Tables : `cybers(id, name, owner_user_id, daily_ai_limit int default 30, plan text default 'standard')`, `subscriptions(cyber_id, paid_until date)`, `ai_usage(cyber_id, day date, count int, primary key(cyber_id, day))`, `admins(user_id)`. RLS : un utilisateur ne voit que son cyber.
  - Fonction SQL `consume_ai(p_cyber uuid) returns table(ok bool, used int, limit int)` : un seul `UPDATE … WHERE count < limit RETURNING`, de façon atomique.
  - Edge Function `POST /ai` corps `{ action: AiAction, input: unknown }` → `{ ok: true, result, used, limit, serverDate }` ou `{ ok: false, reason: "quota" | "expired" | "invalid", used, limit, serverDate }`
  - `type AiAction = "parse_text" | "parse_image" | "rephrase" | "tailor_to_offer"`

Le jour est calculé en UTC (heure d'Abidjan). L'abonnement est vérifié avec `paid_until >= aujourd'hui`.

- [ ] Étape 1 : tests : 30 appels passent et le 31e renvoie `quota` ; deux `consume_ai` en parallèle sur `count = 29` → exactement un `ok` (point d'attention 3) ; un abonnement expiré renvoie `expired` sans décompter ; le compteur repart à 0 le jour suivant.
- [ ] Étape 2 : ÉCHEC → implémenter → OK → commit.

### Tâche 8 : Client IA, prompts et file hors ligne

**Fichiers :** Créer `supabase/functions/ai/prompts.ts`, `supabase/functions/ai/validate.ts`, `src/ai/client.ts`, `src/ai/queue.ts`, `src/ai/merge.ts` · Test : `src/ai/*.test.ts`, `supabase/functions/ai/validate.test.ts`

**Interfaces :**
- Consomme : `/ai`, `cvSchema`, `db.aiJobs`, `cleanText`
- Produit :
  - `runAi(action: AiAction, input: unknown, cvId: string): Promise<AiOutcome>` où `AiOutcome = { kind: "done"; result } | { kind: "queued" } | { kind: "quota" } | { kind: "failed"; message: string }`
  - `flushQueue(): Promise<void>` (appelée quand le réseau revient)
  - `mergeParsed(current: CV, parsed: Partial<CV>): CV` (remplit seulement les champs vides, n'écrase jamais une saisie)
  - Côté serveur : `validateOutput(action, raw, source: string)` qui rejette les sorties non conformes au schéma ou qui contiennent une entreprise ou un diplôme absent du texte source.

Les prompts demandent du JSON strict conforme au schéma, en français professionnel, avec l'interdiction d'inventer. `parse_image` envoie la photo en base64 à Gemini vision.

- [ ] Étape 1 : tests : hors ligne, `runAi` renvoie `queued` et crée un `AiJob` ; `flushQueue` le traite au retour du réseau ; une sortie JSON cassée donne `failed` avec « L'IA n'a pas compris, vérifiez le texte » et le CV reste intact (point d'attention 2) ; une sortie qui ajoute une entreprise absente de la source est rejetée par `validateOutput` ; `mergeParsed` ne remplace pas un nom déjà saisi.
- [ ] Étape 2 : ÉCHEC → implémenter → OK → commit.

### Tâche 9 : Écran « Importer »

**Fichiers :** Créer `src/import/ImportPanel.tsx`, `src/import/extract.ts`, `src/import/voice.ts` · Test : `src/import/extract.test.ts`, `src/import/ImportPanel.test.tsx`

**Interfaces :**
- Consomme : `runAi`, `mergeParsed`, `cleanText`
- Produit : `extractText(file: File): Promise<string>` (.docx avec mammoth, .pdf avec pdfjs, en local et sans IA) ; `<ImportPanel cvId />` avec 4 onglets : Coller (WhatsApp), Photo (fichier ou webcam), Fichier, Dictée.

Word et PDF : le texte est extrait en local, puis envoyé à `parse_text`. La dictée utilise la Web Speech API en `fr-FR` et le texte transcrit va aussi à `parse_text`. Après l'import, on passe à l'éditeur avec les champs remplis en surbrillance pour vérification.

- [ ] Étape 1 : tests : `extractText` d'un .docx de test contient « Licence » ; coller un message WhatsApp avec emojis appelle `parse_text` avec du texte nettoyé ; si l'IA renvoie `quota`, la bannière « IA épuisée pour aujourd'hui, reprise demain » s'affiche et l'onglet Coller garde le texte.
- [ ] Étape 2 : ÉCHEC → implémenter → OK → commit.

### Tâche 10 : « Adapter à une offre » et score

**Fichiers :** Créer `src/tailor/TailorPanel.tsx`, `src/tailor/score.ts` · Test : `src/tailor/score.test.ts`, `src/tailor/TailorPanel.test.tsx`

**Interfaces :**
- Consomme : `runAi("tailor_to_offer", { cv, offer })`, `createVersion`
- Produit : `matchScore(cv: CV, keywords: string[]): { percent: number; missing: string[] }` (calcul local, sans accents, insensible à la casse) ; `<TailorPanel cvId />`

Le serveur renvoie `{ keywords: string[], cv: Partial<CV> }`. Le score est recalculé en local avant et après l'adaptation. Le résultat est enregistré avec `createVersion(cv, "Adapté : <titre de l'offre>")`.

- [ ] Étape 1 : tests : `matchScore` avec 4 mots-clés dont 3 présents → 75 % et 1 manquant ; après l'adaptation, l'original est inchangé et une version 2 existe avec le bon libellé.
- [ ] Étape 2 : ÉCHEC → implémenter → OK → commit.

### Tâche 11 : Connexion, abonnement, grâce hors ligne et compteur

**Fichiers :** Créer `src/account/session.ts`, `src/account/grace.ts`, `src/account/UsageBadge.tsx`, `src/account/LoginPage.tsx` · Test : `src/account/grace.test.ts`

**Interfaces :**
- Consomme : Supabase Auth, réponses `/ai` (`used`, `limit`, `serverDate`)
- Produit : `graceStatus(lastServerDate: string, paidUntil: string, nowLocal: Date): "active" | "grace" | "expired"` ; `<UsageBadge />` qui affiche « 12/30 aujourd'hui »

Un seul compte (email + mot de passe) par cyber, utilisable sur plusieurs postes. Abonnement expiré : la saisie, l'impression et le fichier clients restent accessibles, l'IA est coupée et une bannière invite à renouveler.

- [ ] Étape 1 : tests : `paidUntil` dépassé mais moins de 3 jours depuis `lastServerDate` → `grace` ; 4 jours → `expired` ; `nowLocal` antérieur à `lastServerDate` → `expired` (point d'attention 4).
- [ ] Étape 2 : ÉCHEC → implémenter → OK → commit.

### Tâche 12 : Espace admin de Guy

**Fichiers :** Créer `src/admin/AdminPage.tsx`, `supabase/migrations/0002_admin.sql` · Test : `supabase/tests/admin.sql`

**Interfaces :**
- Produit : fonctions SQL réservées aux `admins` : `admin_create_cyber(name, email)`, `admin_extend(cyber_id, months int)`, `admin_set_limit(cyber_id, limit int)` ; `<AdminPage />` qui liste les cybers, `paid_until`, l'utilisation du jour, avec les boutons « +1 mois » et « Limite ».

- [ ] Étape 1 : tests : un non-admin qui appelle `admin_extend` reçoit une erreur de permission ; `admin_extend(c, 1)` sur un abonnement expiré part d'aujourd'hui, et sur un abonnement actif part de `paid_until`.
- [ ] Étape 2 : ÉCHEC → implémenter → OK → commit.

### Tâche 13 : PWA, hors ligne, export et performance

**Fichiers :** Modifier `vite.config.ts` (vite-plugin-pwa), créer `src/app/online.ts`, `src/export/exportPdf.ts` · Test : `e2e/offline.spec.ts`, `e2e/perf.spec.ts`

**Interfaces :**
- Consomme : `flushQueue`, `CvDocument`
- Produit : `useOnline(): boolean` (déclenche `flushQueue` au retour du réseau) ; `exportPdf(cv)` (`window.print` avec le CSS d'impression, nom de fichier suggéré `CV_<Nom>_<Prénom>.pdf`)

Tout le shell de l'appli et les polices sont mis en cache. Les bibliothèques lourdes (pdfjs, mammoth) ne sont chargées qu'à la demande.

- [ ] Étape 1 : e2e : après un premier chargement, en mode hors ligne, ouvrir l'appli, créer un client, remplir un CV et imprimer fonctionnent ; une action IA hors ligne affiche « En attente de connexion » puis se termine au retour du réseau.
- [ ] Étape 2 : e2e perf : bundle initial ≤ 250 Ko gzip ; l'appli est interactive en moins de 2 s avec un CPU ralenti ×4.
- [ ] Étape 3 : ÉCHEC → implémenter → OK → commit.

### Tâche 14 : Vérification finale

- [ ] `npx vitest run && npx playwright test && supabase test db` → tout passe.
- [ ] Parcours manuel chronométré : message WhatsApp → CV imprimé en moins de 5 minutes ; entretien guidé → CV en moins de 5 minutes.
- [ ] Impression papier en noir et blanc des 8 modèles : tout est lisible.
