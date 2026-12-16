import { db, type Client } from "./db"

/** Minuscules, sans accents. */
function fold(s: string): string {
  return s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim()
}

const digits = (s: string) => s.replace(/\D/gu, "")

export async function createClient(input: Pick<Client, "fullName" | "phone">): Promise<Client> {
  const now = new Date().toISOString()
  const client: Client = { id: crypto.randomUUID(), ...input, createdAt: now, updatedAt: now }
  await db.clients.add(client)
  return client
}

/** Recherche par nom ou téléphone, insensible aux accents, à la casse et aux espaces du numéro. */
export async function searchClients(q: string): Promise<Client[]> {
  const all = await db.clients.orderBy("fullName").toArray()
  const needle = fold(q)
  if (!needle) return all
  const needleDigits = digits(q)
  return all.filter(
    (c) =>
      fold(c.fullName).includes(needle) ||
      (needleDigits !== "" && digits(c.phone).includes(needleDigits)),
  )
}
