# Appli CV pour cyber cafés — Document de conception

Date : 16 décembre 2026 · Porteur : Guy

## 1. Intention

Une application de création de CV qui bat les outils existants en **rapidité** et en **qualité**, vendue aux **informaticiens des cyber cafés** qui font des CV en masse pour leurs clients (en Côte d'Ivoire d'abord).

Pourquoi : chaque minute gagnée par CV, c'est un client de plus servi par le cyber. Chaque CV doit avoir l'air pro pour que le client final reparte content.

**Succès =** un CV propre, imprimé ou envoyé en PDF, en **moins de 5 minutes** (contre 20 à 30 minutes sur Word aujourd'hui), et des cybers qui renouvellent leur abonnement.

## 2. Objectifs, non-objectifs, anti-objectifs

**Objectifs**
- Saisie la plus rapide possible, quelle que soit la façon dont le client apporte ses infos.
- Des modèles beaux et variés, pour que deux clients du même cyber n'aient pas le même CV.
- Mise en page impeccable : jamais de texte coupé, de page à moitié vide ou de débordement (point faible déjà rencontré sur Magic CV AI, à régler à fond).
- Interface rapide et claire : un opérateur pressé doit s'y retrouver sans formation.
- Fonctionne sans connexion pour tout ce qui n'utilise pas l'IA.

**Non-objectifs (version 1)**
- Pas d'appli mobile.
- Pas de vente directe aux chercheurs d'emploi.
- Pas de paiement automatique en ligne (Guy n'a pas de registre de commerce).

**Anti-objectifs (échec même si ça « marche »)**
- Un opérateur bloqué en plein travail (limite IA atteinte, coupure Internet).
- Des factures surprises ou un système de crédits : Guy veut créer la confiance avec un prix fixe.
- Une clé d'API exposée ou des coûts d'IA qui dépassent l'abonnement.

## 3. Utilisateurs et parcours

**Utilisateur :** l'opérateur du cyber. **Bénéficiaire :** son client (le chercheur d'emploi).

### Deux façons d'entrer les infos
1. **Importer** (le client a déjà ses infos) : coller un message WhatsApp, prendre une photo d'un vieux CV ou d'une feuille manuscrite, importer un Word ou un PDF, ou dicter à voix haute. L'IA range tout dans les bonnes rubriques, corrige l'orthographe et reformule en français professionnel. L'opérateur vérifie.
2. **Entretien guidé** (le client n'a jamais fait de CV) : l'appli affiche les questions à poser, une par une, en langage simple. Les réponses courtes sont transformées en phrases pro (ex. « j'aidais ma tante à la boutique » → « Vente et gestion de caisse dans un commerce de détail »).

### Écran final commun
Aperçu en direct → choix du modèle → impression ou PDF (à envoyer par WhatsApp). Le CV est rangé dans le **fichier clients** : un client qui revient fait modifier son CV en 30 secondes.

## 4. Abonnement et limites

- **Abonnement mensuel à prix fixe** par cyber. Prix à fixer par Guy.
- **Un seul compte par cyber**, utilisable sur autant de postes que voulu.
- **Limite par jour sur l'IA seulement**, partagée entre tous les postes (ex. 30 actions IA/jour, remise à zéro à minuit). Valeur réglable par Guy.
- **Illimité :** saisie manuelle, entretien guidé, modèles, impression, PDF, fichier clients.
- Compteur toujours visible (« 12/30 aujourd'hui »). Limite atteinte : message clair, l'opérateur continue à la main, jamais bloqué.
- Plus tard : une formule Pro avec une limite plus haute.
- **Encaissement :** manuel. Le cyber paie Guy par Wave ou Orange Money, Guy active ou prolonge l'abonnement depuis un espace administrateur.

## 5. Hors connexion

- **Marche sans Internet :** entretien guidé, saisie manuelle, modèles, aperçu, impression, PDF, fichier clients (stocké sur le poste).
- **Besoin d'Internet :** actions IA, synchronisation du fichier clients entre postes, vérification de l'abonnement.
- Pendant une coupure : les actions IA sont **mises en attente** et traitées au retour de la connexion. Rien n'est perdu.
- L'abonnement reste valable hors ligne pendant un délai de grâce (proposition : 3 jours), pour ne jamais bloquer un cyber à cause d'une coupure.

## 6. Approches envisagées

| Approche | Avantages | Inconvénients |
|---|---|---|
| **A. Appli web installable (PWA)** — choisie | Icône sur le bureau, hors ligne, mises à jour automatiques, reprend la base Magic CV AI, clé d'API cachée sur le serveur | Impression via le navigateur, un peu moins réglable |
| B. Logiciel Windows (.exe) | Hors ligne et impression très solides, image de « vrai logiciel » | Installation sur chaque poste, mises à jour lourdes, plus long à construire |
| C. Appli mobile | — | Ne correspond pas : les opérateurs travaillent sur les PC du cyber |

**Choix de Guy : A.** Si besoin plus tard, la même appli pourra être emballée en installateur Windows.

## 7. Ce qui est décidé sur la technique

- Base : Magic CV AI (React, TypeScript, Vite, Tailwind, Gemini), retravaillée en profondeur. Guy demande explicitement de **corriger la mise en page, les modèles et l'interface**, avec la rapidité et la qualité en priorité.
- Serveur : Supabase (comptes cyber, abonnements, compteur IA, sauvegarde du fichier clients).
- Les appels IA passent **par le serveur**, jamais directement depuis le poste : la clé reste cachée et la limite journalière ne peut pas être contournée.

## 8. Exigences de qualité

- **Mise en page :** A4, rendu identique à l'écran, à l'impression et en PDF. Gestion propre du passage sur 2 pages (pas de rubrique coupée en plein milieu). Option « tenir sur une page » qui ajuste automatiquement.
- **Modèles :** au moins 8 à 10 au lancement, sobres et variés (classique, moderne, avec ou sans photo, couleurs réglables). Lisibles une fois imprimés en noir et blanc.
- **Vitesse :** l'appli s'ouvre en moins de 2 secondes sur un PC modeste. Raccourcis clavier pour les opérateurs rapides. Aperçu instantané.
- **Langue :** interface et CV en français. L'anglais pour les CV peut venir plus tard.

### Compatibilité ATS (logiciels de tri des recruteurs)
Argument de vente : « vos CV passent les filtres des recruteurs » (multinationales, banques, ONG, Emploi.ci, LinkedIn).

1. **Tous les modèles lisibles par les ATS** (version 1, sans coût d'IA)
   - PDF en vrai texte sélectionnable, jamais en image.
   - Titres de rubriques standards : Expérience professionnelle, Formation, Compétences, etc.
   - Aucune info essentielle cachée dans des icônes, des tableaux ou des mises en colonnes complexes. L'ordre de lecture du PDF suit l'ordre logique du CV.
   - Badge « Compatible ATS » sur les modèles les plus sûrs, dont au moins 2 ou 3 modèles sobres sur une colonne.

2. **« Adapter à une offre »** (version 1, action IA comptée dans la limite du jour)
   - L'opérateur colle l'annonce d'emploi.
   - L'IA intègre les mots-clés pertinents dans le profil et les expériences, **sans jamais inventer** d'expérience, de diplôme ou de compétence.
   - Affiche un **score de correspondance** (ex. « 78 % adapté à cette offre ») et la liste des mots-clés manquants.
   - Le résultat est enregistré comme une **nouvelle version** du CV du client (l'original reste intact). Le cyber peut facturer chaque version adaptée.

## 9. Laissé au constructeur

- Choix précis des bibliothèques (PDF, stockage local, reconnaissance de texte).
- Design détaillé des modèles et de l'interface, dans l'esprit ci-dessus.
- Structure de la base de données.

## 10. Restant à fixer par Guy (n'empêche pas de commencer)

- Prix de l'abonnement mensuel.
- Nombre exact d'actions IA par jour.
- Nom de l'application.
