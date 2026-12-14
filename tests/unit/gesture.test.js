import { describe, expect, it } from 'vitest'
import { gestureMode } from '../../src/input/pointer.js'

describe('gestureMode', () => {
  it.each([
    [0, false, true, 'select'],
    [0, false, false, 'select'],
    [0, true, true, 'rotate'],
    [0, true, false, 'pan'],
    [1, false, true, 'pan'],
    [1, true, true, 'pan'],
    [2, false, true, 'order'],
    [2, true, false, 'order'],
  ])('button %i alt=%s model=%s -> %s', (button, alt, model, mode) => {
    expect(gestureMode(button, alt, model)).toBe(mode)
  })
})
