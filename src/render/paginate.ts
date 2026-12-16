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
