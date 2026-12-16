# Décisions et points reportés — construction v1

## Décisions prises pendant la construction
- pas de CLI supabase ni deno dans l'environnement → tests SQL (T7, T12) exécutés avec @electric-sql/pglite sous vitest (fichiers supabase/tests/*.test.ts) et logique de l'Edge Function écrite en TS pur testé par vitest — coût si faux : à revalider avec `supabase test db` chez Guy.
- e2e Playwright (T4, T13) — si les navigateurs ne s'installent pas, tests marqués skip avec raison et vérification manuelle notée — coût : vérif impression non automatisée.
- pas de clé Gemini ni projet Supabase réels → appels réseau mockés dans les tests ; config par variables d'env.
- re-review scopé fait par le contrôleur (diff de 8 lignes, vérifié conforme) — coût si faux : faible, revu à la revue finale.
- T7 réutilise src/domain/ai.ts pour AiAction (pas de redéfinition) — coût : nul.
- e2e Playwright avec executablePath /usr/bin/google-chrome (téléchargement navigateurs bloqué) — coût : nul.
- profil > 1 page laissé non paginé ; T5 limite le champ Profil à 600 caractères — coût : faible.
- 'Tenir sur une page' non persisté (état éditeur) — accepté v1, coût faible.
- entretien guidé doit demander les années début/fin des expériences (CV sans dates = non pro) — ajout avant revue — coût faible.
- concurrence consume_ai prouvée par UPDATE conditionnel + test séquentiel (PGlite mono-connexion) ; à valider sur vrai Postgres au déploiement — coût : risque faible.
- nouvelle raison 'ai_error' — Task 8 doit la gérer côté client (AiOutcome failed) — coût : nul.
- T13 ne précache pas pdf.js/mammoth ; cache à l'usage (CacheFirst) — coût faible.
- date serveur via RPC SQL server_today() (pas l'en-tête Date, souvent masqué en CORS) — à corriger en T11 — coût faible.
- changements session.ts de T12 (filtre owner_user_id, admin sans cyber non déconnecté) acceptés — nécessaires à l'admin — revue à vérifier.
- job ai_error réessayé sans limite — accepté (serveur rembourse chaque échec, coût IA nul) ; à plafonner si Gemini échoue durablement.

## Petits points reportés (non bloquants)
- Task 1: minor (deferred): voir task-1-review.md section Minor
- Task 2: minor (deferred): voir task-2-review.md (listVersions tri mémoire, createClient nom vide, AiAction à garder dans src/domain/ai.ts)
- Task 3: minor (deferred): titre final orphelin non testé ; test titres isolés partiel ; borne minScale non testée (task-3-review.md)
- Task 4: minor (deferred): keepWithNext→isSectionTitle ; min pages e2e 2 partout ; centres d'intérêt très longs un seul bloc ; warnings fast-refresh (task-4-review.md)
- Task 5: minor (deferred): retry sans backoff ; test scaling CSS seulement ; puces vides split('\n') ; clés index ; double-submit ClientsPage (task-5-review.md)
- Task 6: minor (deferred): pas de retour arrière / quitter en cours d'entretien (task-6-review.md)
- Task 7: minor (deferred): remboursement après minuit tombe sur le nouveau jour ; CORS * à restreindre au déploiement ; index.ts jamais exécuté (task-7-review.md)
- Task 8: minor (deferred): jobs expirés/5xx marqués failed définitivement ; rephrase interview peut écraser une saisie en cours ; course save Interview ; notices simultanées ; rephrase introuvable → profil ; parse_image sans contrôle anti-invention ; validation stricte (sigles) (task-8-review.md)
- Task 9: minor (deferred): gestion d'erreurs chemins photo/texte ; surbrillance tags par index ; warnings oxlint (task-9-review.md)
- Task 10: minor (deferred): pas de test Editor flush bloqué ; commentaire offerText déplacé ; invented() conservateur (task-10-review.md)
- Task 11: minor (deferred): notice "Session expirée" jamais effacée ; voir task-11-review.md
- Task 12: minor (deferred): pg_temp dans search_path ; test anon sur les 4 fonctions ; bandeau "Aucun cyber" pour admin (task-12-review.md)
- Task 13: minor (deferred): cache lazy-assets sans expiration ; chunk supabase non précaché ; listener keydown recréé ; flushPendingAtStart hors ligne/déconnecté ; autoUpdate pendant la saisie (task-13-review.md)
- Final: fix wave 0ef84b4 — re-review clean. minor (deferred): vidage non relancé après 401 avant prochain retour réseau ; createVersion sans transaction
- Correction finale : avis IA écrits en transaction (plus de perte d'avis simultanés) ; test d'ordre rendu indépendant de l'ordre de demandes créées dans la même milliseconde.
