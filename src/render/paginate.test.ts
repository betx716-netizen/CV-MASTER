import { describe, expect, it } from 'vitest'
import { fitScale, paginate, paginateBalanced, type Block } from './paginate'

const b = (id: string, height: number, sectionId = 's', isSectionTitle = false): Block => ({
  id,
  sectionId,
  height,
  isSectionTitle,
})

describe('paginate', () => {
  it('3 blocs de 100 sur une page de 250 donnent 2 pages', () => {
    const pages = paginate([b('a', 100), b('b', 100), b('c', 100)], 250)
    expect(pages.map((p) => p.map((x) => x.id))).toEqual([['a', 'b'], ['c']])
  })

  it('un titre en bas de page passe sur la page suivante avec son premier élément', () => {
    const pages = paginate([b('a', 200), b('t', 30, 'x', true), b('e1', 100, 'x')], 250)
    expect(pages.map((p) => p.map((x) => x.id))).toEqual([['a'], ['t', 'e1']])
  })

  it('un titre tient sur la page si son premier élément tient aussi', () => {
    const pages = paginate([b('t', 30, 'x', true), b('e1', 100, 'x'), b('e2', 100, 'x')], 250)
    expect(pages.map((p) => p.map((x) => x.id))).toEqual([['t', 'e1', 'e2']])
  })

  it('15 expériences de 120 sur une page de 1000 : aucune page vide, aucun titre isolé', () => {
    const blocks: Block[] = [b('t0', 40, 'prof', true), b('p', 80, 'prof'), b('t', 40, 'exp', true)]
    for (let i = 0; i < 15; i++) blocks.push(b(`e${i}`, 120, 'exp'))
    const pages = paginate(blocks, 1000)
    expect(pages.length).toBeGreaterThanOrEqual(2)
    for (const page of pages) {
      expect(page.length).toBeGreaterThan(0)
      expect(page.reduce((s, x) => s + x.height, 0)).toBeLessThanOrEqual(1000)
      expect(page[page.length - 1].isSectionTitle).toBe(false)
    }
    expect(pages.flat().map((x) => x.id)).toEqual(blocks.map((x) => x.id))
  })

  it('un bloc plus haut qu une page est placé seul sur sa page, jamais perdu', () => {
    const pages = paginate([b('a', 100), b('big', 400), b('c', 50)], 250)
    expect(pages.map((p) => p.map((x) => x.id))).toEqual([['a'], ['big'], ['c']])
  })

  it('titre suivi d un bloc géant : le titre reste avec lui', () => {
    const pages = paginate([b('t', 30, 'x', true), b('big', 400, 'x')], 250)
    expect(pages.map((p) => p.map((x) => x.id))).toEqual([['t', 'big']])
  })

  it('liste vide : aucune page', () => {
    expect(paginate([], 250)).toEqual([])
  })
  it('hauteur par page : première page plus courte (en-tête), suivantes plus hautes', () => {
    const blocks = [b('a', 100), b('b', 100), b('c', 100), b('d', 100), b('e', 100)]
    const pages = paginate(blocks, (i) => (i === 0 ? 150 : 350))
    expect(pages.map((p) => p.map((x) => x.id))).toEqual([['a'], ['b', 'c', 'd'], ['e']])
  })
})

describe('fitScale', () => {
  it('retourne 1 si le contenu tient déjà', () => {
    expect(fitScale([b('a', 500)], 1000)).toBe(1)
  })
  it('1100 sur 1000 donne environ 0,909', () => {
    expect(fitScale([b('a', 600), b('b', 500)], 1000)).toBeCloseTo(0.909, 3)
  })
  it('2000 sur 1000 donne null', () => {
    expect(fitScale([b('a', 1000), b('b', 1000)], 1000)).toBeNull()
  })
})

describe('paginateBalanced', () => {
  const sum = (p: Block[]) => p.reduce((s, x) => s + x.height, 0)
  it('répartit 1,2 page en deux pages d’environ 0,6', () => {
    const blocks = Array.from({ length: 12 }, (_, i) => b(`a${i}`, 100))
    expect(paginate(blocks, 1000).map(sum)).toEqual([1000, 200])
    expect(paginateBalanced(blocks, 1000).map(sum)).toEqual([600, 600])
  })
  it('garde le titre avec son premier élément', () => {
    const blocks = [b('a', 300), b('c', 300), b('t', 30, 'x', true), b('e1', 100, 'x'), b('e2', 300, 'x')]
    const pages = paginateBalanced(blocks, 700)
    for (const p of pages) expect(p.at(-1)!.isSectionTitle).toBe(false)
    expect(pages).toHaveLength(2)
  })
  it('ne crée jamais plus de pages que le glouton et respecte la capacité', () => {
    for (let seed = 1; seed < 40; seed++) {
      const blocks = Array.from({ length: 5 + (seed % 17) }, (_, i) => b(`x${i}`, 20 + ((seed * 37 + i * 53) % 280), 's', i % 4 === 0))
      const h = (i: number) => (i === 0 ? 600 : 800)
      const g = paginate(blocks, h)
      const p = paginateBalanced(blocks, h)
      expect(p.length).toBe(g.length)
      expect(p.flat().map((x) => x.id)).toEqual(blocks.map((x) => x.id))
      p.forEach((pg, i) => expect(sum(pg) <= h(i) || pg.filter((x) => !x.isSectionTitle).length === 1).toBe(true))
    }
  })
  it('tient compte d’une première page plus petite', () => {
    const blocks = Array.from({ length: 10 }, (_, i) => b(`a${i}`, 100))
    const pages = paginateBalanced(blocks, (i) => (i === 0 ? 400 : 1000))
    expect(pages.map(sum)).toEqual([300, 700])
  })
  it('une seule page : inchangé', () => {
    const blocks = [b('a', 100), b('b', 100)]
    expect(paginateBalanced(blocks, 1000)).toEqual(paginate(blocks, 1000))
  })
})
