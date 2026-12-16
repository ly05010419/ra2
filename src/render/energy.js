import { discharge } from './discharge.js'
import * as T from 'three'
import { base, vec, sides } from '../engine/kit.js'
import { soviet, studioModel } from '../faction.js'
import { time, isolateModel } from './uniforms.js'
const glow = new T.Scene()
const arcWidthScale = 2
function effect(id, model) {
  const g = new T.Group()
  g.name = id
  g.matrixAutoUpdate = false
  model.updateWorldMatrix(true, false)
  g.matrix.copy(model.matrixWorld)
  glow.add(g)
  return g
}
function amber(g) {
  const profile = [
    [123, 187],
    [126, 198],
    [126, 442],
    [125, 463],
    [119, 482],
    [105, 499],
    [88, 512],
    [58, 523],
    [44, 525],
  ]
  const jar = new T.LatheGeometry(
    profile.map(q => new T.Vector2(...q)),
    96,
  )
  const glass = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec3 N,P;
    void main(){N=normalize(mat3(modelMatrix)*normal);P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
    fragmentShader: `varying vec3 N,P;
    void main(){
      vec3 v=normalize(cameraPosition-P),n=normalize(N),r=reflect(-v,n);
      float rim=pow(1.-abs(dot(n,v)),2.);
      float stripe=pow(max(0.,cos(atan(r.x,r.z)-1.21)),32.)+.68*pow(max(0.,cos(atan(r.x,r.z)+1.08)),16.);
      float flash=pow(max(0.,dot(r,normalize(vec3(.12,.84,.48)))),12.);
      float glare=1.65*flash+.62*stripe+.47*rim+.32*max(0.,n.y);
      vec3 gold=vec3(1.,.64,.15)+vec3(.6,.64,1.)*glare;
      gl_FragColor=vec4(gold,gl_FrontFacing?min(1.,.1+.62*rim+.58*glare+.34*n.y):.1);
    }`,
  })
  const cover = new T.Mesh(jar, glass)
  cover.position.set(48, 0, 26)
  g.add(cover)
}
function arcs(g) {
  for (const s of sides) {
    const path = [
      [s * 158, 131, 214],
      [s * 128, 172, 221],
      [s * 88, 158, 255],
      [s * 63, 226, 242],
      [-s * 44, 104, 294],
      [-s * 117, 207, 238],
      [-s * 47, 242, 171],
    ]
    const curve = new T.CurvePath()
    for (let i = 1; i < path.length; i++) curve.add(new T.LineCurve3(vec(...path[i - 1]), vec(...path[i])))
    for (const [w, alpha] of [
      [3.2, 1],
      [7, 0.4],
      [15, 0.17],
      [30, 0.067],
    ]) {
      const geo = new T.TubeGeometry(curve, 84, w * arcWidthScale, 7)
      const mat = new T.ShaderMaterial({
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        uniforms: { time, alpha: { value: alpha } },
        vertexShader: `uniform float time;
          void main(){
            vec3 p=position;
            float phase=floor(time*9.);
            float u=uv.x;
            p.xy+=sin(3.14159*u)*vec2(14.*sin(phase+u*31.),17.*sin(phase*1.74+u*19.));
            gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          }`,
        fragmentShader: `uniform float alpha;
          void main(){gl_FragColor=vec4(alpha>.9?vec3(.82,.94,1.):vec3(.07,.26,1.),alpha);}`,
      })
      g.add(new T.Mesh(geo, mat))
    }
  }
}
if (soviet) {
  const bolt = discharge(time, arcWidthScale)
  for (const tower of base.children.filter(o => o.name.endsWith('磁能塔'))) {
    const id = tower.name === '能源站 · 东侧磁能塔' ? 'tesla' : 'perimeter'
    effect(id, tower).add(bolt.clone())
  }
  amber(effect('reactor', base.getObjectByName('能源站 · 磁能反应炉')))
  arcs(effect('orb', base.getObjectByName('能源站 · 能量球')))
}
export function renderEnergy(renderer, camera) {
  if (!soviet || (isolateModel.value && !glow.children.some(g => studioModel === g.name))) return false
  for (const g of glow.children) g.visible = !isolateModel.value || studioModel === g.name
  renderer.render(glow, camera)
  return true
}
