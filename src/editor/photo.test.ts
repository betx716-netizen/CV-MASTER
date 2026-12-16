import { describe, expect, it } from 'vitest'
import { fitSize } from './photo'

describe('fitSize', () => {
  it('réduit le grand côté à 600 px en gardant les proportions', () => {
    expect(fitSize(3000, 1500)).toEqual({ width: 600, height: 300 })
    expect(fitSize(1200, 2400)).toEqual({ width: 300, height: 600 })
  })
  it("n'agrandit jamais une petite image", () => {
    expect(fitSize(200, 100)).toEqual({ width: 200, height: 100 })
  })
})
