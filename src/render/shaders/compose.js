import { soviet } from '../../faction.js'
import shipyard from './shipyard.glsl?raw'
import yardSurface from './yard-surface.glsl?raw'
import yardRound from './yard-round.glsl?raw'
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
  'reactor-origin': soviet ? 'vec2(365.,757.)' : 'vec2(503.,744.)',
  'sea-color': soviet ? 'water(p,d,grain)' : 'dockWater(water(p,d,grain),eye,d)',
  'yard-round': yardRound,
  'yard-surface': soviet ? yardSurface : shipyard,
  'yard-light': soviet
    ? `
    if(poseId==60. && pass==0){gl_FragColor=vec4(yardSurface(n,eye,L,sun,ambient,grain),1.);return;}
    if(poseId==64. && pass==0 && wp.y<1.04){gl_FragColor=vec4(forecourt(n,sun,ambient,grain),1.);return;}
    `
    : 'if(poseId==72. && pass==0){gl_FragColor=vec4(shipyardSurface(n,eye),1.);return;}\n',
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
