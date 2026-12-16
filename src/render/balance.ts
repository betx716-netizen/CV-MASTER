import { paginate, paginateBalanced, type Block } from './paginate'

export type Column = 'main' | 'side'

/** Une rubrique telle que mesurée dans chaque colonne où elle peut vivre. */
export type BalanceSection = {
  key: string
  /** Colonne par défaut du modèle. */
  home: Column
  /** Déplaçable dans l'autre colonne (sinon épinglée dans `home`). */
  movable: boolean
  /** Blocs mesurés dans chaque colonne (la version de l'autre colonne n'est requise que si la rubrique est déplaçable). */
  blocks: Partial<Record<Column, Block[]>>
}

export type BalanceInput = {
  /** Rubriques dans l'ordre de lecture de la colonne principale, puis de la colonne latérale (voir `columnOrder`). */
  sections: BalanceSection[]
  /** Ordre des rubriques dans chaque colonne (une rubrique venue de l'autre colonne se place à son rang). */
  order: Record<Column, string[]>
  /** Hauteur utile de la page i dans chaque colonne. */
  pageHeight: Record<Column, (pageIndex: number) => number>
  /** Sans colonne latérale : tout va dans la principale, rien n'est déplacé. */
  single?: boolean
}

export type BalanceResult = {
  assignment: Record<string, Column>
  main: Block[][]
  side: Block[][]
  pages: number
  /** Écart de hauteur entre les deux colonnes sur la dernière page (px). */
  diff: number
  /** Rubriques hors de leur colonne par défaut. */
  moves: number
  /** Pages minimales de la colonne latérale seule (remplissage glouton). */
  sideMin?: number
}

/** Écart toléré (part de la hauteur de page) pour préférer le placement par défaut du modèle. */
export const DIFF_TOLERANCE = 0.04

const sum = (blocks: Block[] = []) => blocks.reduce((s, b) => s + b.height, 0)

function evaluate(input: BalanceInput, assignment: Record<string, Column>): BalanceResult {
  const byKey = new Map(input.sections.map((s) => [s.key, s]))
  const column = (col: Column) =>
    input.order[col].flatMap((k) => {
      const s = byKey.get(k)
      if (!s || (input.single ? col !== 'main' : assignment[k] !== col)) return []
      return s.blocks[col] ?? []
    })
  const mainBlocks = column('main')
  const sideBlocks = input.single ? [] : column('side')
  // Nombre minimal de pages (remplissage glouton), puis répartition équilibrée de chaque colonne sur ces pages.
  const sideMin = paginate(sideBlocks, input.pageHeight.side).length
  const pages = Math.max(paginate(mainBlocks, input.pageHeight.main).length, sideMin, 1)
  const main = paginateBalanced(mainBlocks, input.pageHeight.main, pages)
  const side = input.single ? [] : paginateBalanced(sideBlocks, input.pageHeight.side, pages)
  const diff = input.single ? 0 : Math.abs(sum(main[pages - 1]) - sum(side[pages - 1]))
  const moves = input.sections.filter((s) => assignment[s.key] !== s.home).length
  return { assignment, main, side, pages, diff, moves, sideMin }
}

/**
 * Choisit la colonne de chaque rubrique déplaçable : (a) le moins de pages, puis (b) les deux colonnes
 * de la dernière page aussi égales que possible, puis (c) le placement par défaut du modèle
 * (à écart quasi égal, à `DIFF_TOLERANCE` de page près). Au plus 2^6 combinaisons, calcul pur.
 */
export function chooseBalance(input: BalanceInput): BalanceResult {
  const home = Object.fromEntries(input.sections.map((s) => [s.key, s.home])) as Record<string, Column>
  const free = input.single
    ? []
    : input.sections.filter((s) => s.movable && sum(s.blocks.main) > 0 && sum(s.blocks.side) > 0).map((s) => s.key)
  const results: BalanceResult[] = []
  for (let mask = 0; mask < 1 << free.length; mask++) {
    const assignment = { ...home }
    free.forEach((k, i) => {
      if (mask & (1 << i)) assignment[k] = home[k] === 'main' ? 'side' : 'main'
    })
    results.push(evaluate(input, assignment))
  }
  const minPages = Math.min(...results.map((r) => r.pages))
  const fewest = results.filter((r) => r.pages === minPages)
  const minDiff = Math.min(...fewest.map((r) => r.diff))
  const tol = DIFF_TOLERANCE * input.pageHeight.main(minPages - 1)
  const close = fewest.filter((r) => r.diff <= minDiff + tol)
  close.sort((a, b) => a.moves - b.moves || a.diff - b.diff)
  return close[0]
}

/** Facteurs de réduction essayés pour tenir sur une page de moins (au plus −10 %). */
export const FIT_FACTORS = [1, 0.95, 0.9] as const

/**
 * Auto-ajustement : à partir des résultats par facteur (même ordre que `FIT_FACTORS`), garde le plus grand
 * facteur qui économise une page ; sinon 1.
 */
export function chooseFit(results: BalanceResult[], factors: readonly number[] = FIT_FACTORS): { factor: number; result: BalanceResult } {
  const base = results[0]
  for (let i = 1; i < results.length; i++) {
    if (results[i] && results[i].pages < base.pages) return { factor: factors[i], result: results[i] }
  }
  return { factor: 1, result: base }
}
