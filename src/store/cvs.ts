import { migrateTemplateId, normalizeCV, type CV } from "../domain/cv"
import { db } from "./db"

export async function saveCV(cv: CV): Promise<void> {
  await db.cvs.put(cv)
}

export async function getCV(id: string): Promise<CV | undefined> {
  const cv = await db.cvs.get(id)
  return cv && normalizeCV(cv)
}

export async function listVersions(clientId: string): Promise<CV[]> {
  const all = (await db.cvs.where("clientId").equals(clientId).toArray()).map(normalizeCV)
  return all.sort((a, b) => a.version - b.version)
}

/** Copie `from` en nouvelle version (nouvel id, version = plus haute version du client + 1, parentId = from.id). L'original n'est pas modifié. */
export async function createVersion(from: CV, label: string): Promise<CV> {
  const now = new Date().toISOString()
  const siblings = await db.cvs.where("clientId").equals(from.clientId).toArray()
  const version = Math.max(from.version, ...siblings.map((c) => c.version)) + 1
  const next: CV = {
    ...structuredClone(normalizeCV(from)),
    id: crypto.randomUUID(),
    version,
    parentId: from.id,
    label,
    createdAt: now,
    updatedAt: now,
  }
  await db.cvs.add(next)
  return next
}

/** Résumé léger d'un CV pour le tableau de bord (sans photo ni contenu). */
export type CvSummary = { clientId: string; updatedAt: string; templateId: string }

/** Parcourt les CV en ne gardant que les champs utiles : pas de photos en mémoire. */
export async function listCvSummaries(): Promise<CvSummary[]> {
  const out: CvSummary[] = []
  await db.cvs.each((cv) => {
    out.push({ clientId: cv.clientId, updatedAt: cv.updatedAt, templateId: migrateTemplateId(cv.templateId) })
  })
  return out
}
