export type Block = {
  id: string
  sectionId: string
  height: number
  isSectionTitle: boolean
}

/** Regroupe chaque titre de rubrique avec le bloc qui le suit (son premier élément). */
function toUnits(blocks: Block[]): Block[][] {
  const units: Block[][] = []
  let current: Block[] = []
  for (const block of blocks) {
    current.push(block)
    if (!block.isSectionTitle) {
      units.push(current)
      current = []
    }
  }
  if (current.length > 0) units.push(current)
  return units
}

const totalHeight = (blocks: Block[]) => blocks.reduce((sum, b) => sum + b.height, 0)

/**
 * Répartit les blocs sur des pages. Un bloc n'est jamais coupé, un titre reste avec
 * son premier élément, aucune page vide. Un bloc plus haut qu'une page occupe seul sa page.
 * La hauteur peut dépendre de la page (en-tête plus haut sur la première).
 */
export function paginate(blocks: Block[], pageHeight: number | ((pageIndex: number) => number)): Block[][] {
  const heightOf = typeof pageHeight === 'number' ? () => pageHeight : pageHeight
  const pages: Block[][] = []
  let page: Block[] = []
  let used = 0
  for (const unit of toUnits(blocks)) {
    const h = totalHeight(unit)
    if (page.length > 0 && used + h > heightOf(pages.length)) {
      pages.push(page)
      page = []
      used = 0
    }
    page.push(...unit)
    used += h
  }
  if (page.length > 0) pages.push(page)
  return pages
}

/** Échelle (≤ 1) pour tenir sur une page ; null si elle devrait passer sous minScale. */
export function fitScale(blocks: Block[], pageHeight: number, minScale = 0.85): number | null {
  const total = totalHeight(blocks)
  if (total <= pageHeight) return 1
  const scale = pageHeight / total
  return scale >= minScale ? scale : null
}

/**
 * Pagination équilibrée : même règles que `paginate` (bloc jamais coupé, titre avec son premier élément),
 * mais le contenu est réparti à peu près également sur `pageCount` pages (par défaut : le nombre minimal
 * donné par `paginate`) au lieu de remplir la première page et de laisser un reliquat sur la dernière.
 * Minimise l'écart quadratique des taux de remplissage (hauteur / capacité de la page) à leur cible commune, sans dépasser
 * la capacité (sauf bloc plus haut qu'une page, seul sur sa page). Ne rajoute jamais de page.
 */
export function paginateBalanced(
  blocks: Block[],
  pageHeight: number | ((pageIndex: number) => number),
  pageCount?: number,
): Block[][] {
  const heightOf = typeof pageHeight === 'number' ? () => pageHeight : pageHeight
  const greedy = paginate(blocks, heightOf)
  const units = toUnits(blocks)
  const n = Math.min(pageCount ?? greedy.length, units.length)
  if (n <= 1 || (pageCount === undefined && greedy.length <= 1)) return greedy
  const U = units.length
  const prefix = [0]
  for (const u of units) prefix.push(prefix[prefix.length - 1] + totalHeight(u))
  // cost[k][i] : meilleur coût pour placer les i premières unités sur k pages ; from[k][i] : coupure précédente.
  const cost: number[][] = Array.from({ length: n + 1 }, () => new Array(U + 1).fill(Infinity))
  const from: number[][] = Array.from({ length: n + 1 }, () => new Array(U + 1).fill(-1))
  cost[0][0] = 0
  let capSum = 0
  for (let k = 0; k < n; k++) capSum += heightOf(k)
  const target = prefix[U] / capSum
  for (let k = 1; k <= n; k++) {
    const cap = heightOf(k - 1)
    for (let i = k; i <= U - (n - k); i++) {
      for (let j = i - 1; j >= k - 1; j--) {
        const load = prefix[i] - prefix[j]
        if (load > cap && i - j > 1) break
        if (cost[k - 1][j] === Infinity) continue
        const r = Math.min(load / cap, 1)
        const c = cost[k - 1][j] + (r - target) ** 2
        if (c < cost[k][i]) {
          cost[k][i] = c
          from[k][i] = j
        }
      }
    }
  }
  if (cost[n][U] === Infinity) return greedy
  const pages: Block[][] = []
  let i = U
  for (let k = n; k >= 1; k--) {
    const j = from[k][i]
    pages.unshift(units.slice(j, i).flat())
    i = j
  }
  return pages
}
