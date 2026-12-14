// Shader stages live in .glsl files. Shared code is pulled in with
// `#include <tidal/name>`, expanded here before three.js sees the source.
import alloy from './alloy.glsl?raw'
import contact from './contact.glsl?raw'
import finishSampling from './finish-sampling.glsl?raw'
import lacquer from './lacquer.glsl?raw'
import noise from './noise.glsl?raw'
import nursery from './nursery.glsl?raw'
import oceanField from './ocean-field.glsl?raw'
import oceanRipple from './ocean-ripple.glsl?raw'
import panels from './panels.glsl?raw'
import profile from './profile.glsl?raw'
import realtimeMaterial from './realtime-material.glsl?raw'
import sections from './sections.glsl?raw'
import swell from './swell.glsl?raw'
import terrain from './terrain.glsl?raw'
import yard from './yard.glsl?raw'

export const chunks = {
  alloy,
  contact,
  'finish-sampling': finishSampling,
  lacquer,
  noise,
  nursery,
  'ocean-field': oceanField,
  'ocean-ripple': oceanRipple,
  panels,
  profile,
  'realtime-material': realtimeMaterial,
  sections,
  swell,
  terrain,
  yard,
}

const INCLUDE = /#include <tidal\/([\w-]+)>/g

/** Expand `#include <tidal/name>` markers. Chunks are inserted verbatim. */
export function composeShader(source, library = chunks) {
  return source.replace(INCLUDE, (_, name) => {
    if (!Object.hasOwn(library, name)) throw new Error(`Unknown shader chunk: ${name}`)
    return library[name]
  })
}
