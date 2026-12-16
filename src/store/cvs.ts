import type { CV } from "../domain/cv"
import { db } from "./db"

export async function saveCV(cv: CV): Promise<void> {
  await db.cvs.put(cv)
}

export function getCV(id: string): Promise<CV | undefined> {
  return db.cvs.get(id)
}

export async function listVersions(clientId: string): Promise<CV[]> {
  const all = await db.cvs.where("clientId").equals(clientId).toArray()
  return all.sort((a, b) => a.version - b.version)
}

/** Copie `from` en nouvelle version (nouvel id, version+1, parentId = from.id). L'original n'est pas modifié. */
export async function createVersion(from: CV, label: string): Promise<CV> {
  const now = new Date().toISOString()
  const next: CV = {
    ...structuredClone(from),
    id: crypto.randomUUID(),
    version: from.version + 1,
    parentId: from.id,
    label,
    createdAt: now,
    updatedAt: now,
  }
  await db.cvs.add(next)
  return next
}
