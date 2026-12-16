import Dexie, { type EntityTable } from "dexie"
import type { AiAction } from "../domain/ai"
import type { CV } from "../domain/cv"

export type Client = {
  id: string
  fullName: string
  phone: string
  createdAt: string
  updatedAt: string
}

export type AiJob = {
  id: string
  kind: AiAction
  payload: unknown
  cvId: string
  status: "pending" | "done" | "failed"
  /** Résultat IA d'un travail traité depuis la file (hors fusion CV). */
  result?: unknown
  createdAt: string
}

export type MetaEntry = { key: string; value: unknown }

class CvCyberDB extends Dexie {
  clients!: EntityTable<Client, "id">
  cvs!: EntityTable<CV, "id">
  aiJobs!: EntityTable<AiJob, "id">
  meta!: EntityTable<MetaEntry, "key">

  constructor() {
    super("cv-cyber")
    this.version(1).stores({
      clients: "id, fullName, updatedAt",
      cvs: "id, clientId, [clientId+version], updatedAt",
      aiJobs: "id, cvId, status, createdAt",
      meta: "key",
    })
  }
}

export const db = new CvCyberDB()
