import { describe, expect, it } from 'vitest'
import { chooseBalance, chooseFit, type BalanceInput, type BalanceSection, type Column } from './balance'
import type { Block } from './paginate'

/** Rubrique de `n` éléments de hauteur `h` (plus un titre de 20), identique dans les deux colonnes sauf `sideH`. */
function sec(key: string, home: Column, n: number, h: number, movable = true, sideH = h): BalanceSection {
  const mk = (hh: number): Block[] => [
    { id: `${key}-t`, sectionId: key, height: 20, isSectionTitle: true },
    ...Array.from({ length: n }, (_, i) => ({ id: `${key}-${i}`, sectionId: key, height: hh, isSectionTitle: false })),
  ]
  return { key, home, movable, blocks: { main: mk(h), side: mk(sideH) } }
}

function input(sections: BalanceSection[], page = 1000): BalanceInput {
  return {
    sections,
    order: {
      main: sections.filter((s) => s.home === 'main').map((s) => s.key).concat(sections.filter((s) => s.home === 'side').map((s) => s.key)),
      side: sections.filter((s) => s.home === 'side').map((s) => s.key).concat(sections.filter((s) => s.home === 'main').map((s) => s.key)),
    },
    pageHeight: { main: () => page, side: () => page },
  }
}

describe('chooseBalance', () => {
  it('rien ne bouge quand le placement par défaut est déjà équilibré', () => {
    const r = chooseBalance(input([sec('experience', 'main', 5, 100, false), sec('competences', 'side', 4, 100), sec('langues', 'side', 1, 60)]))
    expect(r.pages).toBe(1)
    expect(r.moves).toBe(0)
  })

  it('expérience longue + colonne latérale courte : les rubriques déplaçables vont dans la colonne la plus courte', () => {
    // Compétences par défaut dans la principale (comme Moderne) : elles la font déborder.
    const r = chooseBalance(input([sec('competences', 'main', 3, 100), sec('experience', 'main', 8, 100, false), sec('langues', 'side', 2, 50)]))
    expect(r.assignment.competences).toBe('side')
    expect(r.pages).toBe(1)
  })

  it('longue liste de compétences + colonne principale courte : les compétences passent dans la principale', () => {
    const r = chooseBalance(
      input([sec('experience', 'main', 2, 100, false), sec('profil', 'side', 2, 100, false), sec('competences', 'side', 9, 80), sec('langues', 'side', 1, 60)]),
    )
    expect(r.assignment.competences).toBe('main')
    expect(r.pages).toBe(1)
  })

  it('CV très long : plusieurs pages, les deux colonnes servent sur la dernière', () => {
    const r = chooseBalance(
      input([sec('experience', 'main', 18, 100, false), sec('competences', 'side', 6, 100), sec('outils', 'side', 4, 100), sec('langues', 'side', 3, 100), sec('profil', 'side', 2, 100, false)]),
    )
    expect(r.pages).toBeGreaterThanOrEqual(2)
    expect(r.side.length).toBe(r.pages)
    expect(r.main.length).toBe(r.pages)
    expect(r.diff).toBeLessThan(350)
  })

  it('à écart quasi égal, garde le placement par défaut', () => {
    const r = chooseBalance(input([sec('experience', 'main', 4, 100, false), sec('a', 'side', 1, 30), sec('b', 'side', 3, 100)]))
    expect(r.moves).toBe(0)
  })

  it('une seule colonne : tout dans la principale', () => {
    const r = chooseBalance({ ...input([sec('experience', 'main', 12, 100, false), sec('competences', 'side', 2, 100)]), single: true })
    expect(r.side).toEqual([])
    expect(r.pages).toBe(2)
    expect(r.main.flat().map((b) => b.id)).toContain('competences-0')
  })
})

describe('chooseFit', () => {
  const mk = (scale: number) =>
    chooseBalance({ ...input([sec('experience', 'main', 8, 100 * scale, false), sec('competences', 'side', 2, 100 * scale)]), single: true })

  it('CV presque sur une page : réduit automatiquement (au plus 10 %)', () => {
    const fit = chooseFit([mk(1), mk(0.95), mk(0.9)])
    expect(mk(1).pages).toBe(2)
    expect(fit.factor).toBe(0.95)
    expect(fit.result.pages).toBe(1)
  })

  it('garde le plus grand facteur suffisant, et 1 quand la réduction ne sauve aucune page', () => {
    const fake = (pages: number) => ({ ...mk(1), pages })
    expect(chooseFit([fake(2), fake(1), fake(1)]).factor).toBe(0.95)
    expect(chooseFit([fake(3), fake(3), fake(3)]).factor).toBe(1)
  })
})
