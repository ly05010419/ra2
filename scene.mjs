import fs from 'node:fs'
const read=f=>fs.readFileSync(f,'utf8')
export const script=read('vendor/three.js').replace(/export\s*\{([^}]+)\};?\s*$/,(_,names)=>'const THREE={'+names.split(',').map(s=>s.trim().split(/\s+as\s+/).reverse().join(':')).join(',')+'};')
export const proceduralMode=process.env.TIDAL_PROCEDURAL==='1'
const fullArt=['architecture','roofing','fleet','depot','workshop','fenestration','utilities','cladding','registration','courtyard','grove','pavement','access','margins','crew','woodland','embankment','south','understory','tide','finishes','panels','profiles','sections','nursery']
if(proceduralMode){
 fullArt.splice(fullArt.indexOf('fleet'),0,'procedural-fleet')
 fullArt.splice(fullArt.indexOf('registration'),0,'procedural-architecture')
}
function readArt(name){
 const source=read('src/'+name+'.js')
 if(!proceduralMode||name!=='fleet')return source
 // Leave the standard vehicle assembly and detailed accessories in place.
 const importedOnly='  if(!parts.length)return\n'
 const rideHeight='  let tyreBottom=Infinity'
 if(!source.includes(importedOnly)||!source.includes(rideHeight))throw Error('Missing fleet assembly hook')
 return source.replace(importedOnly,'')
  .replace(rideHeight,'  let tyreBottom=proceduralVehicle(g,upper,i)')
}
const baselineMode=process.env.TIDAL_BASE&&!proceduralMode
const art=(baselineMode?['finishes','panels','profiles','sections','nursery']:fullArt)
 .filter(n=>fs.existsSync('src/'+n+'.js')).map(readArt).join('\n;\n')
 .replace('/* PAINT_BOOK */{}',()=>read('src/paint.json').trim()).replace('/* PROFILES */{}',()=>read('src/profiles.json').trim())
const artReady=art.replace('/* CURE_BOOK */{}',()=>read('src/curing.json').trim()).replace('/* PANEL_BOOK */{}',()=>read('src/panels.json').trim()).replace('/* MILLING */{}',()=>read('src/milling.json').trim()).replace('/* SHELTER_BOOK */{}',()=>read('src/shelter.json').trim()).replace('/* LOBE_BOOK */{}',()=>read('src/lobes.json').trim()).replace('/* TEMPER */{}',()=>read('src/temper.json').trim()).replace('/* BAYS */{}',()=>read('src/bays.json').trim()).replace('/* NURSERY */{}',()=>read('src/nursery.json').trim()).replace('/* DIMENSIONS */{}',()=>read('src/sections.json').trim()).replace('/* STOCK */{}',()=>read('src/grades.json').trim())+(baselineMode?'':'\n;'+read('src/headland.js'))
let effects=read('src/effects.js').replace('/* CLIMATE */[]',()=>read('src/climate.json').trim())
effects=effects.replace('/* SPECTRUM */[]',()=>read('src/spectrum.json').trim())
effects=effects.replace('// SECTIONS_GLSL',()=>read('src/sections.glsl'))
effects=effects.replace('// NURSERY_GLSL',()=>read('src/nursery.glsl'))
effects=effects.replace('// ALLOY_GLSL',()=>read('src/alloy.glsl')+read('src/panels.glsl'))
effects=effects.replace('// CONTACT_GLSL',()=>read('src/contact.glsl'))
effects=effects.replace('// REALTIME_MATERIAL_GLSL',()=>read('src/realtime-material.glsl'))
effects=effects.replace('// PROFILE_GLSL',()=>read('src/profile.glsl'))
// The coast is evaluated from the same world-space function in both stages.
const sea=read('src/ocean.glsl')
const shared=effects.slice(effects.indexOf(' float hash2('),effects.indexOf(' float fb('))+sea.slice(0,sea.indexOf(' // Value and analytic gradient'))
effects=effects.replace('// SWELL_GLSL',()=>shared+read('src/swell.glsl'))
effects=effects.replace('// COAST_FIELD_GLSL',()=>shared)
effects=effects.replace('float coast(vec2 p);',()=>sea)
effects=effects.replace('// TERRAIN_GLSL',()=>read('src/terrain.glsl')+'\n'+read('src/lacquer.glsl')+'\n'+read('src/yard.glsl'))
let models=read('src/models.js').replace('/* MIXTURES */{}',()=>read('src/concrete.json').trim())
if(proceduralMode){
 const start=models.indexOf('for(const object of BLENDER_GEOMETRY.objects')
 const end=models.indexOf('// Batch repeated components',start)
 if(start<0||end<0)throw Error('Missing model import section')
 models=models.slice(0,start)+models.slice(end)
}
const viewer=proceduralMode
 ?read('src/main.js').replaceAll('tidalPerspective','tidalProceduralPerspective').replace('./build-version.js?t=','./pure-build-version.js?t=')
 :read('src/main.js')
export const app=[models,effects,read('src/camera.js'),read('src/input-trace.js'),read('src/tactics.js'),read('src/performance-hud.js'),read('src/frame-benchmark.js'),viewer].join('\n').replace('// ART_MODULES',()=>';\n'+artReady+'\n;')
