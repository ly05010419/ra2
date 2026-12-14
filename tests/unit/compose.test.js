import { describe, expect, it } from 'vitest'
import { chunks, composeShader } from '../../src/render/shaders/compose.js'

describe('composeShader', () => {
  const library = { noise: 'float n();', 'ocean-field': 'float coast();' }

  it('expands tidal includes verbatim', () => {
    const source = 'a\n#include <tidal/noise>\nb #include <tidal/ocean-field>'
    expect(composeShader(source, library)).toBe('a\nfloat n();\nb float coast();')
  })

  it('leaves three.js includes for the renderer', () => {
    expect(composeShader('#include <common>', library)).toBe('#include <common>')
  })

  it('rejects unknown chunks', () => {
    expect(() => composeShader('#include <tidal/missing>', library)).toThrow('Unknown shader chunk: missing')
  })

  it('does not treat inherited properties as chunks', () => {
    expect(() => composeShader('#include <tidal/toString>', library)).toThrow('Unknown shader chunk')
  })

  it('expands every include in the real shader stages', () => {
    for (const name of Object.keys(chunks)) {
      expect(composeShader(`#include <tidal/${name}>`)).toBe(chunks[name])
    }
  })
})
