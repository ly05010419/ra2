import sovietDock from './soviet-dock.glsl?raw'
import industrial from './industrial.glsl?raw'
import heavy from './heavy.glsl?raw'
import research from './research.glsl?raw'
import energy from './energy.glsl?raw'
import monuments from './monuments.glsl?raw'
import factory from './factory.glsl?raw'
import { soviet, studioModel, studioIds } from '../../faction.js'
import refinery from './refinery.glsl?raw'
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

// Poses 78 and 79 are static Allied buildings, but mobile Soviet hulls.
export const chunks = {
  'motion-count': soviet ? '15' : '13',
  'rigid-pose': soviet ? '(id>=52.&&id<=58.)||id==78.||id==79.' : 'id>=52.&&id<=58.',
  'rigid-slot': soviet ? 'id>=78.?int(id)-78+13:int(id)-52' : 'int(id)-52',
  'vessel-shadow': soviet ? '||poseId==78.||poseId==79.' : '',
  'reactor-origin': soviet ? 'vec2(365.,757.)' : 'vec2(503.,744.)',
  'dock-contact': 'sea=dockContact(sea,eye,waves);',
  studio: studioModel
    ? `
#ifndef GROUND_BAKE
  if(isolateModel&&pass==0&&poseId!=${studioIds[studioModel]}.){
    if(poseId!=97.)discard;
    gl_FragColor=vec4(${studioModel === 'refinery' ? 'studioFloor()' : studioModel === 'factory' ? 'vec3(.975)' : 'vec3(.995)'},1.);
    return;
  }
#endif
`
    : '',
  'yard-round': yardRound,
  'yard-surface': soviet
    ? yardSurface +
      '\n' +
      refinery +
      '\n' +
      factory +
      '\n' +
      monuments +
      '\n' +
      energy +
      '\n' +
      research +
      '\n' +
      heavy +
      '\n' +
      industrial +
      '\n' +
      sovietDock
    : shipyard,
  'yard-light': soviet
    ? `
    if((poseId==78.||poseId==79.)&&pass==0){gl_FragColor=vec4(boatSurface(n,eye,sun,ambient,grain),1.);return;}
    if(poseId==75.&&pass==0){gl_FragColor=vec4(dockSurface(n,eye,sun,ambient,grain),1.);return;}
    if((poseId==73.||poseId==74.||(poseId>=80.&&poseId<=82.))&&pass==0){gl_FragColor=vec4(industrialMetal(n,eye,sun,ambient,grain),1.);return;}
    if(poseId>=52.&&poseId<=58.&&pass==0){gl_FragColor=vec4(vehicleSurface(n,eye,sun,ambient,grain),1.);return;}
    if(poseId>=67. && poseId<=72. && pass==0){gl_FragColor=vec4(laboratoryMetal(n,eye,sun,ambient,grain),1.);return;}
    if(poseId==48. && pass==0){gl_FragColor=vec4(powerSurface(reactorFrame,n,eye,sun,ambient,grain),1.);return;}
    if(poseId==50. && pass==0){gl_FragColor=vec4(powerSurface(nuclearFrame,n,eye,sun,ambient,grain),1.);return;}
    if(poseId==66. && pass==0){gl_FragColor=vec4(powerSurface(orbFrame,n,eye,sun,ambient,grain),1.);return;}
    if(poseId==61. && pass==0){gl_FragColor=vec4(castSurface(barracksFrame,false,n,eye,sun,ambient,grain),1.);return;}
    if(poseId==65. && pass==0){gl_FragColor=vec4(castSurface(radarFrame,true,n,eye,sun,ambient,grain),1.);return;}
    if(poseId==62. && pass==0){gl_FragColor=vec4(factorySurface(n,eye,sun,ambient,grain),1.);return;}
    if(poseId==63. && pass==0){gl_FragColor=vec4(refinerySurface(n,eye,L,sun,ambient,grain),1.);return;}
    if(poseId==60. && pass==0){gl_FragColor=vec4(yardSurface(n,eye,sun,ambient,grain),1.);return;}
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
