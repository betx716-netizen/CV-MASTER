import { describe, expect, it } from 'vitest'
import { clampOffset, cropRect, displayScale } from './crop'

const base = { imgW: 800, imgH: 400, frame: 200, zoom: 1, offsetX: 0, offsetY: 0 }

describe('recadrage', () => {
  it('zoom 1 : le petit côté remplit le cadre', () => {
    expect(displayScale(base)).toBe(0.5)
    expect(cropRect(base)).toEqual({ sx: 200, sy: 0, size: 400 })
  })
  it('zoom 2 : la zone source est deux fois plus petite et reste centrée', () => {
    expect(cropRect({ ...base, zoom: 2 })).toEqual({ sx: 300, sy: 100, size: 200 })
  })
  it('déplacer l\'image vers la droite montre la partie gauche', () => {
    // décalage de 50 px écran = 100 px image
    expect(cropRect({ ...base, offsetX: 50 }).sx).toBe(100)
  })
  it('le décalage est borné : pas de bord vide', () => {
    expect(clampOffset({ ...base, offsetX: 9999, offsetY: 9999 })).toEqual({ x: 100, y: 0 })
    expect(cropRect({ ...base, offsetX: -9999 })).toEqual({ sx: 400, sy: 0, size: 400 })
    const r = cropRect({ ...base, zoom: 3, offsetX: 9999, offsetY: -9999 })
    expect(r.sx).toBeCloseTo(0)
    expect(r.size).toBeCloseTo(400 / 3)
    expect(r.sy + r.size).toBeLessThanOrEqual(400.0001)
  })
  it('zoom hors bornes ramené entre 1 et 3', () => {
    expect(displayScale({ ...base, zoom: 10 })).toBe(1.5)
    expect(displayScale({ ...base, zoom: 0.2 })).toBe(0.5)
  })
})
