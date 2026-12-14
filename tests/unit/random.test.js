import { describe, expect, it } from 'vitest'
import { createRandom } from '../../src/engine/kit.js'

describe('createRandom', () => {
  it('is deterministic for a seed', () => {
    const a = createRandom(417),
      b = createRandom(417)
    const first = Array.from({ length: 50 }, a)
    expect(Array.from({ length: 50 }, b)).toEqual(first)
  })

  it('returns values in [0, 1)', () => {
    const random = createRandom(0)
    for (let i = 0; i < 10_000; i++) {
      const value = random()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })

  it('keeps independent streams independent', () => {
    const a = createRandom(1),
      b = createRandom(1)
    a()
    a()
    expect(b()).not.toBe(a())
  })

  // The pour and steam seeds are the states the former scene-wide stream
  // (seed 47) had reached when those modules started drawing.
  it.each([
    [286, 3263557717],
    [286 + 2 * 455 + 91205, 779856882],
  ])('seed after %i draws from 47 continues the legacy stream (%i)', (draws, seed) => {
    const legacy = createRandom(47)
    for (let i = 0; i < draws; i++) legacy()
    const fresh = createRandom(seed)
    expect(Array.from({ length: 20 }, fresh)).toEqual(Array.from({ length: 20 }, legacy))
  })
})
