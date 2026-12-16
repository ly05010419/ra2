import * as T from 'three'
import { ground } from '../engine/kit.js'
import { soviet, studioModel } from '../faction.js'
import { kirovGeometry } from '../world/soviet/kirov.js'
import { isolateModel, time } from './uniforms.js'
import fragmentShader from './shaders/kirov.frag.glsl?raw'
const formation = new T.Scene()
export const airships = []
if (soviet) {
  const geometry = kirovGeometry()
  const finish = new T.ShaderMaterial({
    vertexColors: true,
    fragmentShader,
    vertexShader: `varying vec3 p,n,eye,tint;
    void main(){
      p=position;n=normal;tint=color;
      eye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix)/dot(modelMatrix[0].xyz,modelMatrix[0].xyz)-p;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  })
  const footprint = new T.PlaneGeometry(335, 121).rotateX(-Math.PI / 2)
  const penumbra = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 st;
    void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st;
    void main(){float d=length(st*vec2(.98,1.2));
    gl_FragColor=vec4(.08,.07,.11,.31*(1.-smoothstep(.51,.99,d)));}`,
  })
  for (const [x, y, h, yaw, scale] of [
    [128, 558, 321, 0.05, 0.97],
    [1591, 906, 340, 3.06, 0.92],
    [1420, 1104, 295, 3.36, 0.84],
  ]) {
    const ship = new T.Group()
    ship.name = '基洛夫 ' + (airships.length + 1)
    ship.add(new T.Mesh(geometry, finish))
    const shadow = new T.Mesh(footprint, penumbra)
    const origin = ground(x, y).setY(h)
    ship.position.copy(origin)
    ship.rotation.y = yaw
    ship.scale.setScalar(scale)
    shadow.scale.copy(ship.scale)
    formation.add(ship, shadow)
    ship.userData.shadow = shadow
    airships.push(ship)
  }
}

export function renderAirships(renderer, camera) {
  if (!soviet || (isolateModel.value && studioModel !== 'kirov')) return
  for (const [i, ship] of airships.entries()) {
    const shadow = ship.userData.shadow
    const hull = ship.children[0]
    const t = time.value,
      phase = i * 2.39
    ship.visible = !isolateModel.value || i === 0
    shadow.visible = !isolateModel.value
    hull.position.y = 0
    hull.rotation.z = 0
    if (!isolateModel.value) {
      hull.position.y = 6 * Math.sin(0.62 * t + phase)
      hull.rotation.z = 0.022 * Math.sin(0.57 * t + phase)
      shadow.position.copy(ship.position).setY(1.42)
      shadow.position.x -= ship.position.y * 0.24
      shadow.position.z += ship.position.y * 0.36
      shadow.rotation.y = ship.rotation.y
    }
  }
  renderer.render(formation, camera)
}
