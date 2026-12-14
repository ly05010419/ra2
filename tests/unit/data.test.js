// Shape checks for the calibration tables. A malformed edit to one of these
// JSON files would otherwise only show up as a subtly wrong frame.
import { describe, expect, it } from 'vitest'
import bayOffsets from '../../src/data/bay-offsets.json'
import climate from '../../src/data/climate.json'
import concreteMixtures from '../../src/data/concrete-mixtures.json'
import cureBook from '../../src/data/cure-book.json'
import lobeBook from '../../src/data/lobe-book.json'
import milling from '../../src/data/milling.json'
import nurseryPlan from '../../src/data/nursery-plan.json'
import paintBook from '../../src/data/paint-book.json'
import profileAdjustments from '../../src/data/profile-adjustments.json'
import sectionLayout from '../../src/data/section-layout.json'
import shelterBook from '../../src/data/shelter-book.json'
import skySpectrum from '../../src/data/sky-spectrum.json'
import stockGrades from '../../src/data/stock-grades.json'
import temperGrades from '../../src/data/temper-grades.json'
import { aprons } from '../../src/world/layout.js'

const finite = value => typeof value === 'number' && Number.isFinite(value)

// Every table maps an id to a fixed-width row of finite numbers.
const rowTables = {
  'bay-offsets': [bayOffsets, 2187],
  'cure-book': [cureBook, 16],
  'lobe-book': [lobeBook, 52],
  milling: [milling, 16],
  'nursery-plan': [nurseryPlan, 6],
  'paint-book': [paintBook, 32],
  'profile-adjustments': [profileAdjustments, 12],
  'section-layout': [sectionLayout, 51],
  'shelter-book': [shelterBook, 36],
  'temper-grades': [temperGrades, 4],
}

describe('calibration tables', () => {
  it.each(Object.entries(rowTables))('%s rows have the expected width', (name, [table, width]) => {
    const rows = Object.values(table)
    expect(rows.length).toBeGreaterThan(0)
    for (const row of rows) {
      expect(row).toHaveLength(width)
      expect(row.every(finite)).toBe(true)
    }
  })

  it('stock grades are finite numbers', () => {
    expect(Object.values(stockGrades).every(finite)).toBe(true)
  })

  it.each([
    ['climate', climate, 128],
    ['sky-spectrum', skySpectrum, 48],
  ])('%s is a flat list of %i numbers', (name, list, length) => {
    expect(list).toHaveLength(length)
    expect(list.every(finite)).toBe(true)
  })

  it('has one concrete grade per slab of each apron', () => {
    for (const [u, , v, , n, m] of aprons) {
      const grades = concreteMixtures[`${u}/${v}`]
      if (!grades) continue
      expect(grades).toHaveLength(n * m)
      expect(grades.every(finite)).toBe(true)
    }
    const keys = new Set(aprons.map(([u, , v]) => `${u}/${v}`))
    for (const key of Object.keys(concreteMixtures)) expect(keys.has(key)).toBe(true)
  })
})
