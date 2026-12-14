import { describe, expect, it, vi } from 'vitest'
import { KEY_ACTIONS, keyAction } from '../../src/input/keyboard.js'

const key = (code, extra = {}) => ({ code, target: { tagName: 'CANVAS' }, ...extra })

describe('keyAction', () => {
  it.each(Object.entries(KEY_ACTIONS))('maps %s to %s', (code, action) => {
    expect(keyAction(key(code))).toBe(action)
  })
  it('ignores unbound keys', () => {
    expect(keyAction(key('KeyZ'))).toBeNull()
  })
  it.each([['ctrlKey'], ['metaKey'], ['altKey']])('ignores shortcuts with %s held', modifier => {
    expect(keyAction(key('KeyR', { [modifier]: true }))).toBeNull()
  })
  it('ignores typing in inputs', () => {
    expect(keyAction(key('KeyR', { target: { tagName: 'INPUT' } }))).toBeNull()
  })
  it('ignores keys while the inspector is open', () => {
    expect(keyAction(key('KeyR'), true)).toBeNull()
  })
})

describe('bindKeyboard', () => {
  it('runs the bound action and suppresses browser defaults for Space', async () => {
    const { bindKeyboard } = await import('../../src/input/keyboard.js')
    const window = {}
    vi.stubGlobal('window', window)
    vi.stubGlobal('document', { querySelector: () => null })
    const actions = { pressPause: vi.fn(), reset: vi.fn() }
    bindKeyboard(actions)
    const preventDefault = vi.fn()
    window.onkeydown({ ...key('Space'), preventDefault })
    expect(actions.pressPause).toHaveBeenCalledOnce()
    expect(preventDefault).toHaveBeenCalledOnce()
    window.onkeydown({ ...key('KeyR'), preventDefault })
    expect(actions.reset).toHaveBeenCalledOnce()
    expect(preventDefault).toHaveBeenCalledOnce()
    window.onkeydown({ ...key('KeyZ'), preventDefault })
    vi.unstubAllGlobals()
  })
})
