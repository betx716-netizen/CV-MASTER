import "fake-indexeddb/auto"
import { beforeEach, describe, expect, it } from "vitest"
import { db } from "./db"
import { createClient, searchClients } from "./clients"

beforeEach(async () => {
  await db.clients.clear()
})

describe("searchClients", () => {
  beforeEach(async () => {
    await createClient({ fullName: "Koné Awa", phone: "07 01 02 03 04" })
    await createClient({ fullName: "Traoré Ibrahim", phone: "05 55 66 77 88" })
  })

  it("trouve « Koné Awa » avec « kone » (insensible aux accents et à la casse)", async () => {
    const r = await searchClients("kone")
    expect(r.map((c) => c.fullName)).toEqual(["Koné Awa"])
    expect((await searchClients("KONÉ")).length).toBe(1)
  })

  it("trouve par téléphone, avec ou sans espaces", async () => {
    expect((await searchClients("0555")).map((c) => c.fullName)).toEqual(["Traoré Ibrahim"])
    expect((await searchClients("05 55 66")).length).toBe(1)
  })

  it("requête vide : tous les clients", async () => {
    expect((await searchClients("  ")).length).toBe(2)
  })

  it("aucun résultat", async () => {
    expect(await searchClients("zzz")).toEqual([])
  })
})
