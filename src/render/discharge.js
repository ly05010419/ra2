import * as T from 'three'
import { hoops, globe } from '../world/soviet/energy/rings.js'

// One depth-tested ribbon mesh per tower. Adjacent spans use identical anchors
// on the hoops, even while the jitter in the middle changes between frames.
export function discharge(time, widthScale) {
  const vertices = [],
    directions = [],
    uv = [],
    branches = [],
    indices = []
  function ribbon(origin, end, flash = 0, thickness = 1) {
    const steps = flash === 0 ? 24 : thickness > 0.6 ? 12 : 6
    const delta = end.clone().sub(origin)
    for (let j = 0; j <= steps; j++) {
      const u = j / steps
      const point = origin.clone().lerp(end, u)
      const k = vertices.length / 3
      for (const side of [-1, 1]) {
        vertices.push(...point)
        directions.push(...delta)
        branches.push(flash, thickness)
        uv.push(u, side)
      }
      if (j) indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  }
  for (let ray = 0; ray < 7; ray++) {
    const a = 0.4 + (ray * Math.PI * 2) / 7
    const points = hoops.map(({ y, radius }) => new T.Vector3(Math.sin(a) * radius, y, Math.cos(a) * radius))
    for (let i = 1; i < points.length; i++) ribbon(points[i - 1], points[i])
  }

  // Stagger the roots in azimuth and elevation, not screen space. A fork
  // shares the midpoint and the flash envelope of its parent streamer.
  const centre = new T.Vector3(0, globe.y, 0)
  for (let i = 0; i < 16; i++) {
    const a = 2.4 * i + 0.67
    const normal = new T.Vector3().setFromSphericalCoords(1, Math.acos(0.93 - (1.42 * i) / 15), a)
    const tangent = new T.Vector3(Math.cos(a), 0, -Math.sin(a))
    const root = centre.clone().addScaledVector(normal, globe.radius - 1)
    const tip = root
      .clone()
      .addScaledVector(normal, 87 + 35 * Math.sin(1.7 * i + 0.6))
      .addScaledVector(tangent, 38 * Math.cos(3 * i))
    const split = root.clone().lerp(tip, 0.5)
    const fork = split
      .clone()
      .addScaledVector(normal, 32)
      .addScaledVector(tangent, i % 2 ? 39 : -39)
    fork.y += 18 * Math.sin(a)
    ribbon(root, tip, i + 1, 0.89)
    ribbon(split, fork, i + 1, 0.49)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('along', new T.Float32BufferAttribute(directions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('branch', new T.Float32BufferAttribute(branches, 2))
  geo.setIndex(indices)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { time, widthScale: { value: widthScale } },
    vertexShader: `
      uniform float time,widthScale;
      attribute vec3 along;
      attribute vec2 branch;
      varying float across,power,opacity;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        vec3 axis=mat3(modelViewMatrix)*along;
        vec2 lateral=vec2(-axis.y,axis.x)/max(.001,length(axis.xy));
        float phase=floor(time*11.)+dot(modelMatrix[3].xz,vec2(.13,.41))+dot(along.xz,vec2(.82,.43));
        float jitter=fract(sin(phase+uv.x*98.)*314.15)-.5;
        float offset=sin(uv.x*3.14159)*(8.5*jitter+4.*sin(phase*1.7+uv.x*13.));
        float scale=length(modelMatrix[0].xyz);
        float width=widthScale*max(25.*scale,-p.z*.012/projectionMatrix[1][1]);
        opacity=1.;
        if(branch.x>0.){
          float seed=branch.x*2.39+dot(modelMatrix[3].xz,vec2(.021,.051));
          float flash=sin(seed+time*(7.+mod(branch.x,4.)))+.35*sin(time*27.+seed);
          opacity=smoothstep(-.64,.18,flash)*(1.-smoothstep(.65,1.,uv.x));
          width*=branch.y*(1.-.8*uv.x);
          float hold=branch.y>.6?abs(sin(uv.x*6.283185)):sin(uv.x*3.14159);
          offset=hold*(12.*jitter+6.*sin(phase+uv.x*17.))*branch.y;
          offset+=smoothstep(.5,1.,uv.x)*15.*sin(phase+seed);
        }
        p.xy+=lateral*(scale*offset+uv.y*width);
        across=uv.y;
        power=.82+.18*cos(phase*2.);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying float across,power,opacity;
      void main(){
        float d=abs(across);
        float core=1.-smoothstep(.048,.15,d);
        vec3 color=mix(vec3(.095,.16,1.),vec3(.95,1.,1.),core);
        float alpha=core+power*(1.16*exp(-4.*d)+.26*exp(-2.*d))*(1.-d);
        gl_FragColor=vec4(color,opacity*min(1.,alpha));
      }`,
  })
  return new T.Mesh(geo, material)
}
