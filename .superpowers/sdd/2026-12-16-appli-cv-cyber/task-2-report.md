# Task 2 report — stockage local Dexie

Implemented: src/store/db.ts (Dexie "cv-cyber", tables clients, cvs, aiJobs, meta; types Client, AiJob), src/store/clients.ts (createClient, searchClients accent/case-insensitive, phone digits match), src/store/cvs.ts (saveCV, getCV, listVersions sorted by version, createVersion with structuredClone, new id, version+1, parentId), src/domain/ai.ts (AiAction placeholder for Task 7). Deps: dexie, fake-indexeddb (dev).

TDD: RED `npx vitest run src/store` -> 2 files failed (modules ./db, ./cvs missing). GREEN `npm test` -> 4 files, 17 tests passed. `tsc -b` clean. oxlint: one pre-existing warning in sanitize.ts (Task 1).

Self-review: createVersion does not change the original; deep copy tested. searchClients scans the table (fine for a cyber's client volume).
