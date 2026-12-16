import "fake-indexeddb/auto"
import { beforeEach, describe, expect, it } from "vitest"
import { emptyCV } from "../domain/cv"
import { db } from "./db"
import { createVersion, getCV, listCvSummaries, listVersions, saveCV } from "./cvs"

beforeEach(async () => {
  await db.cvs.clear()
})

describe("cvs : anciens CV", () => {
  it("un CV enregistré avant les champs Magic CV se charge avec les valeurs par défaut", async () => {
    const { itTools: _a, softSkills: _b, paperSize: _c, fontScale: _d, ...old } = emptyCV("c1")
    const { website: _w, ...identity } = old.identity
    await db.cvs.put({ ...old, identity } as never)
    const cv = await getCV(old.id)
    expect(cv?.itTools).toEqual([])
    expect(cv?.softSkills).toEqual([])
    expect(cv?.paperSize).toBe("A4")
    expect(cv?.fontScale).toBe(1)
    expect(cv?.identity.website).toBe("")
    expect((await listVersions("c1"))[0].paperSize).toBe("A4")
  })
})

describe("cvs", () => {
  it("saveCV puis getCV", async () => {
    const cv = emptyCV("c1")
    await saveCV(cv)
    expect(await getCV(cv.id)).toEqual(cv)
    expect(await getCV("inconnu")).toBeUndefined()
  })

  it("createVersion laisse l'original identique en base", async () => {
    const orig = emptyCV("c1")
    orig.profile = "Comptable"
    await saveCV(orig)
    const before = await getCV(orig.id)
    const v2 = await createVersion(orig, "Pour Orange CI")
    expect(await getCV(orig.id)).toEqual(before)
    expect(v2.id).not.toBe(orig.id)
    expect(v2.parentId).toBe(orig.id)
    expect(v2.version).toBe(orig.version + 1)
    expect(v2.label).toBe("Pour Orange CI")
    expect(v2.profile).toBe("Comptable")
    expect(await getCV(v2.id)).toEqual(v2)
  })

  it("la copie est profonde", async () => {
    const orig = emptyCV("c1")
    orig.skills = ["Excel"]
    await saveCV(orig)
    const v2 = await createVersion(orig, "v2")
    v2.skills.push("Word")
    expect(orig.skills).toEqual(["Excel"])
  })

  it("listVersions : seulement le client, triées par version", async () => {
    const a = emptyCV("c1")
    await saveCV(a)
    const b = await createVersion(a, "b")
    await saveCV(emptyCV("c2"))
    const list = await listVersions("c1")
    expect(list.map((c) => c.id)).toEqual([a.id, b.id])
  })

  it("deux adaptations depuis la même version : v2 puis v3 (plus haute version du client + 1)", async () => {
    const orig = emptyCV("c1")
    await saveCV(orig)
    const a = await createVersion(orig, "Pour Orange CI")
    const b = await createVersion(orig, "Pour MTN")
    expect([a.version, b.version]).toEqual([2, 3])
    expect(b.parentId).toBe(orig.id)
  })
})

describe("cvs : résumés du tableau de bord", () => {
  it("ne renvoie que client, date et modèle (ancien id converti), sans photo", async () => {
    const cv = emptyCV("c1")
    cv.identity.photo = "data:image/jpeg;base64,AAAA"
    await db.cvs.put({ ...cv, templateId: "classique" })
    const [s] = await listCvSummaries()
    expect(Object.keys(s).sort()).toEqual(["clientId", "templateId", "updatedAt"])
    expect(s).toEqual({ clientId: "c1", updatedAt: cv.updatedAt, templateId: "minimalist" })
  })
})
