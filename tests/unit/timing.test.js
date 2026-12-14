import { describe, expect, it } from 'vitest'
import { frameStep } from '../../src/app/timing.js'

describe('frameStep', () => {
  it('converts milliseconds to seconds', () => {
    expect(frameStep(16)).toBeCloseTo(0.016)
  })
  it('never runs backwards', () => {
    expect(frameStep(-5)).toBe(0)
  })
  it('caps long stalls at 80 ms', () => {
    expect(frameStep(5000)).toBe(0.08)
  })
})
