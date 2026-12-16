import { expect, it } from 'vitest'
import { Group } from 'three'
import { cellSize, foundationScale, foundations } from '../../src/world/buildings/footprints.js'
import { crown, growCanopies } from '../../src/world/vegetation/canopy.js'
import { ball } from '../../src/engine/kit.js'
import { tankScale } from '../../src/world/vehicles/scale.js'

it('matches ground areas on a shared grid without stretching the models', () => {
  expect(foundationScale('NACNST', 256, 256)).toBeCloseTo(1.14)
  for (const [id, [width, depth]] of Object.entries(foundations)) {
    const scale = foundationScale(id, 320, 165)
    expect(320 * scale * 165 * scale).toBeCloseTo(width * depth * cellSize ** 2)
  }
  expect(85.45 * tankScale(85.45)).toBeCloseTo(93 * tankScale(93))
  expect(98.6 * tankScale(98.6, true)).toBeCloseTo(cellSize * 1.15)
})

it('replaces solid crown proxies with layered leaves at each planted point', () => {
  const parent = new Group()
  crown(parent, 0x506829, 4, 17, 3, 10, 11, 12)
  growCanopies()
  expect(parent.children).toHaveLength(3)
  for (const layer of parent.children) {
    expect(layer.position.toArray()).toEqual([4, 17, 3])
    expect(layer.geometry).not.toBe(ball)
    const indices = layer.geometry.userData.liveIndices
    expect(indices.length).toBeGreaterThan(0)
    expect(indices.length % 6).toBe(0)
    expect(Math.max(...indices)).toBeLessThan(layer.geometry.attributes.position.count)
  }
})
