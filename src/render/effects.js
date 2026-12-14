import alloyGlsl from './shaders/alloy.glsl?raw'
import contactGlsl from './shaders/contact.glsl?raw'
import lacquerGlsl from './shaders/lacquer.glsl?raw'
import noiseGlsl from './shaders/noise.glsl?raw'
import nurseryGlsl from './shaders/nursery.glsl?raw'
import oceanFieldGlsl from './shaders/ocean-field.glsl?raw'
import oceanRippleGlsl from './shaders/ocean-ripple.glsl?raw'
import panelsGlsl from './shaders/panels.glsl?raw'
import profileGlsl from './shaders/profile.glsl?raw'
import realtimeMaterialGlsl from './shaders/realtime-material.glsl?raw'
import sectionsGlsl from './shaders/sections.glsl?raw'
import swellGlsl from './shaders/swell.glsl?raw'
import terrainGlsl from './shaders/terrain.glsl?raw'
import yardGlsl from './shaders/yard.glsl?raw'
import climateData from '../data/climate.json'
import skySpectrum from '../data/sky-spectrum.json'
import * as T from 'three'
import { rand, scene } from '../engine/kit.js'
import { world } from '../world/index.js'
import { makeLobeMap, makeMilledMap, makeShelterMap, makeTemperMap, samples } from '../world/calibration/finishes.js'
import { makePanelMap } from '../world/calibration/panels.js'
import { profileData, profileMap } from '../world/calibration/profiles.js'
import { bayCount, bayData, bayMap, bayWidth, stationData, stations } from '../world/calibration/sections.js'
import { nurseryMap } from '../world/calibration/nursery.js'
export const time = { value: 0 },
  pass = { value: 0 }
// Shared physical controls for the coast, ground cover, paved surfaces
// and sky light. All terms belong to materials or lighting, in world space.
const climate = { value: new Float32Array(climateData) }
const spectrum = { value: new Float32Array(skySpectrum) }
export const sunlight = { value: new T.Vector2(1.464, 2.3435) }
export const intensity = { value: new T.Vector2(1.2137452, 1.0668196) }
// Insulated sheet, vent, crane, hangar, ducts, generator, stack, loading dock,
// refinery, barracks. Values are shared across complete material families.
export const coating = {
  value: new Float32Array([
    0.038, 0.028, -0.036, 0.014, 0.006, 0, -0.082, -0.002, 0.014, -0.03, -0.098, 0.022, 0.006, -0.004, -0.036, -0.012,
    0.01, -0.046, -0.078, 0.016, -0.062, -0.016, -0.072, -0.012, 0, 0.02, -0.064, 0.046, 0, 0.004, -0.082, -0.008,
    -0.002, -0.062, -0.018, 0.06, -0.028, -0.02, 0.018, 0.018, -0.014, -0.042, -0.024, 0.006, -0.046, 0.006, 0.038, 0,
    -0.042, -0.09, 0.002, 0.012, 0.046, 0.032, 0.066, -0.008, 0.016, -0.06, 0.076, 0.008, 0.044, 0.012, -0.034, 0.012,
    0.02, -0.008, -0.002, 0.01, -0.018, -0.014, -0.018, -0.006, -0.004, 0.066, 0.026, 0.02, -0.022, -0.026, -0.136,
    -0.002,
  ]),
}
const lamp = new T.WebGLRenderTarget(4096, 4096, { minFilter: T.NearestFilter, magFilter: T.NearestFilter })
const canopy = new T.WebGLRenderTarget(3072, 3072, { minFilter: T.NearestFilter, magFilter: T.NearestFilter })
const emptyDepth = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, T.RGBAFormat, T.UnsignedByteType)
emptyDepth.needsUpdate = true
export const unitMotion = { value: Array.from({ length: 13 }, () => new T.Matrix4()) }
export const strides = { value: Array.from({ length: 6 }, () => new T.Vector4()) }
const movingLamp = new T.WebGLRenderTarget(2048, 2048, { minFilter: T.NearestFilter, magFilter: T.NearestFilter })
for (const target of [lamp, movingLamp]) {
  const depth = new T.DepthTexture(target.width, target.height, T.UnsignedIntType)
  depth.compareFunction = T.LessEqualCompare
  depth.minFilter = depth.magFilter = T.LinearFilter
  target.depthTexture = depth
}
const terrainLightMap = new T.WebGLRenderTarget(4096, 4096)
const terrainLightReady = { value: false }
const coastField = new T.WebGLRenderTarget(2048, 2048, { depthBuffer: false })
const coastFieldReady = { value: false }
const shadowTileCount = 32
const shadowTileData = new Uint8Array(shadowTileCount * shadowTileCount)
const shadowTiles = new T.DataTexture(shadowTileData, shadowTileCount, shadowTileCount, T.RedFormat)
const excludeMoving = { value: false }
// Repeat a tile of random lattice values for live material noise. Filtering
// at the smoothed lattice coordinate replaces four hashes per noise sample.
function makeNoiseMap() {
  const size = 256,
    values = new Uint8Array(size * size)
  let seed = 0x143ca2bd
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    values[i] = seed >>> 24
  }
  const texture = new T.DataTexture(values, size, size, T.RedFormat)
  texture.minFilter = texture.magFilter = T.LinearFilter
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.needsUpdate = true
  return texture
}
const noiseMap = makeNoiseMap()
const lobeTable = makeLobeMap()
// The coefficients in the source book are signed multiples of 1/255.
// Bias them into RGBA8 so hardware interpolation preserves the same ramp.
const lobeRamp = new T.DataTexture(
  Uint8Array.from(lobeTable.image.data, value => Math.round(value * 255) + 128),
  lobeTable.image.width,
  lobeTable.image.height,
)
lobeRamp.minFilter = lobeRamp.magFilter = T.LinearFilter
lobeRamp.needsUpdate = true
function makeWaveCells(noise) {
  const { data, width } = noise.image
  const corners = new Uint8Array(data.length * 4)
  for (let y = 0; y < width; y++) {
    const row = y * width,
      nextRow = ((y + 1) % width) * width
    for (let x = 0; x < width; x++) {
      const nextX = (x + 1) % width,
        i = 4 * (row + x)
      corners[i] = data[row + x]
      corners[i + 1] = data[row + nextX]
      corners[i + 2] = data[nextRow + x]
      corners[i + 3] = data[nextRow + nextX]
    }
  }
  const texture = new T.DataTexture(corners, width, width)
  texture.needsUpdate = true
  return texture
}
const finishSampling = `
   temper=texelFetch(temperMap,ivec2(int(batchID)%128,int(batchID)/128),0);
   pigment=texelFetch(samples,ivec2(0,int(paintID)),0);
   pigment.rgb+=grade*vec3(.025,.025,.024);
   pigment.w+=grade*.0045;
   response=texelFetch(samples,ivec2(1,int(paintID)),0);
   polish=texelFetch(samples,ivec2(2,int(paintID)),0);
   scatterGain=texelFetch(samples,ivec2(3,int(paintID)),0);
   reflectionGain=texelFetch(samples,ivec2(4,int(paintID)),0);
   ageing=texelFetch(samples,ivec2(5,int(paintID)),0);
   interreflection=texelFetch(samples,ivec2(6,int(paintID)),0);
   anisotropy=texelFetch(samples,ivec2(7,int(paintID)),0);
`
export const lighting = new T.ShaderMaterial({
  side: T.DoubleSide,
  uniforms: {
    time,
    pass,
    unitMotion,
    strides,
    excludeMoving,
    unitShadows: { value: emptyDepth },
    unitDepth: { value: movingLamp.depthTexture },
    sunDepth: { value: lamp.depthTexture },
    shadowTiles: { value: shadowTiles },
    drawUnitShadows: { value: false },
    terrainLightReady,
    terrainLightMap: { value: terrainLightMap.texture },
    coastFieldReady,
    coastField: { value: coastField.texture },
    sunlight,
    intensity,
    climate,
    spectrum,
    coating,
    noiseMap: { value: noiseMap },
    waveCells: { value: makeWaveCells(noiseMap) },
    temperMap: { value: makeTemperMap() },
    panelMap: { value: makePanelMap() },
    milledMap: { value: makeMilledMap() },
    shelterMap: { value: makeShelterMap() },
    lobeMap: { value: lobeTable },
    lobeRamp: { value: lobeRamp },
    stations: { value: stations },
    bayMap: { value: bayMap },
    nurseryMap: { value: nurseryMap },
    samples: { value: samples },
    profileMap: { value: profileMap },
    shadows: { value: emptyDepth },
    heights: { value: emptyDepth },
  },
  vertexShader: `
 uniform highp sampler2D samples,temperMap;
 attribute vec2 stock; attribute float sheet;
 ${nurseryGlsl}
 ${sectionsGlsl}
 ${profileGlsl}
#ifdef LIVE_RENDERING
 const int pass=0;
#else
 uniform int pass;
#endif
 uniform vec2 sunlight,intensity;
 varying vec3 wp,wn,localStation; flat varying vec3 paint; flat varying float finish,poseId,paintID,bushID,batchID,sheetID;
#ifdef LIVE_RENDERING
 const bool realtimeRendering=true;
 flat varying float grade;
#else
 const bool realtimeRendering=false;
 flat varying vec4 pigment,response,polish,scatterGain,reflectionGain,temper;
 flat varying vec4 ageing,interreflection,anisotropy;
#endif
 uniform highp float time;
 uniform vec4 spectrum[12];
 uniform bool excludeMoving;
 uniform mat4 unitMotion[13];
 uniform vec4 strides[6];
 ${noiseGlsl}${oceanFieldGlsl}${swellGlsl}
 // All flag colors and badges use the same local displacement.
 vec2 clothWave(vec3 p,float span){
  float t=max(0.,p.x-1.3);
  float q=t*.16+p.y*.052;
  float amplitude=smoothstep(0.,span*.75,t);
  float ripple=sin(q-time*5.6)-sin(q);
  float swell=sin(q*.48-time*2.7)-sin(q*.48);
  return amplitude*vec2(1.35*ripple+1.6*swell,2.4*ripple+3.1*swell);
 }
 void bendCloth(inout vec3 p,inout vec3 n,float span){
  vec2 wave=clothWave(p,span);
  vec2 dx=(clothWave(p+vec3(.2,0.,0.),span)-wave)*5.;
  vec2 dy=(clothWave(p+vec3(0.,.2,0.),span)-wave)*5.;
  vec3 tangent=vec3(1.,dx),vertical=vec3(0.,1.+dy.x,dy.y),depth=vec3(0.,0.,1.);
  n=normalize(cross(vertical,depth)*n.x+cross(depth,tangent)*n.y+cross(tangent,vertical)*n.z);
  p.yz+=wave;
 }
 void crownWind(inout vec3 p,inout vec3 normal,vec4 tree){
  float t=clamp((p.y-tree.z*.24)/(tree.z*.76),0.,1.);
  float weight=t*t*(3.-2.*t);
  float slope=6.*t*(1.-t)/(tree.z*.76);
  float phase=dot(tree.xy,vec2(.007,-.009))+p.y*.025;
  float gust=sin(phase-time*1.65)-sin(phase);
  float gustSlope=.025*(cos(phase-time*1.65)-cos(phase));
  vec3 rippleAxis=vec3(.039,.046,.054);
  float u=dot(p,rippleAxis);
  float flutter=sin(u-time*3.1)-sin(u);
  vec3 flutterSlope=rippleAxis*(cos(u-time*3.1)-cos(u));
  vec3 bend=vec3(-.72,.14,.67)*tree.z*.027;
  vec3 ripple=vec3(.57,.72,.24)*1.85;
  vec3 dy=vec3(0.,1.,0.);
  vec3 gustGradient=dy*(slope*gust+weight*gustSlope);
  vec3 rippleGradient=dy*slope*flutter+weight*flutterSlope;
  // The cofactor of the deformation Jacobian carries the leaf normal
  // with the moving surface, including where the bending strength changes.
  vec3 x=vec3(1.,0.,0.)+bend*gustGradient.x+ripple*rippleGradient.x;
  vec3 y=dy+bend*gustGradient.y+ripple*rippleGradient.y;
  vec3 z=vec3(0.,0.,1.)+bend*gustGradient.z+ripple*rippleGradient.z;
  normal=normalize(cross(y,z)*normal.x+cross(z,x)*normal.y+cross(x,y)*normal.z);
  p+=weight*(bend*gust+ripple*flutter);
 }
 void moveUnit(inout vec3 p,inout vec3 n,float id){
  if(id>=52.&&id<=58.){
   mat4 motion=unitMotion[int(id)-52];
   if(motion[3][3]>0.){
    p=(motion*vec4(p,1.)).xyz;
    n=mat3(motion)*n;
   }
  }
  if(id>=32.&&id<=37.){
   int crew=int(id)-32;
   vec4 stride=strides[crew];
   vec2 side=vec2(stride.z,-stride.w);
   vec2 forward=vec2(stride.w,stride.z);
   float leg=smoothstep(-1.,1.,dot(p.xz-stride.xy,side))*2.-1.;
   mat4 motion=unitMotion[crew+7];
   if(motion[3][3]>0.){
    float gait=motion[0][3];
    float foot=1.-smoothstep(3.,24.,p.y);
    p.xz+=forward*leg*gait*foot;
    p.y+=foot*max(0.,leg*gait)*.44;
    p=mat3(motion)*p+motion[3].xyz;
    n=mat3(motion)*n;
   }
  }
 }
#ifdef MOBILE_SHADOW
 attribute float shadowPose;
 void main(){
  wp=position;
  poseId=shadowPose;
  vec3 unused=vec3(0.);
#ifndef FITTED_UNIT_SHADOW
  if(poseId>=52.){
   dimension(wp,unused,int(poseId),localStation);
   assemble(wp,unused,int(poseId));
  }
#endif
  moveUnit(wp,unused,poseId);
  gl_Position=vec4((wp.xz+sunlight*wp.y)/1550.,.9-wp.y*.006,1.);
 }
#else
 void main(){
  vec3 localPosition=position,localNormal=normal;
  if(sheet<-1.5&&time!=0.&&pass==0)bendCloth(localPosition,localNormal,-sheet-2.);
  wp=(instanceMatrix*vec4(localPosition,1.)).xyz;
  if(realtimeRendering){
   vec3 a=instanceMatrix[0].xyz,b=instanceMatrix[1].xyz,c=instanceMatrix[2].xyz;
   vec3 x=cross(b,c);
   // Normalized cofactors give the inverse transpose without division.
   wn=normalize(sign(dot(a,x))*(x*localNormal.x+cross(c,a)*localNormal.y+cross(a,b)*localNormal.z));
  }else wn=normalize(transpose(inverse(mat3(instanceMatrix)))*localNormal);
  paint=instanceColor;
  bushID=floor(paint.r*.0625);paint.r-=bushID*16.;
  if(bushID>0.)grow(wp,wn,int(bushID));
  finish=floor(paint.r*.5);paint.r-=finish*2.;
#ifdef FIXED_STRUCTURE_POSE
  poseId=FIXED_STRUCTURE_POSE;
#else
  poseId=floor(paint.g*.5);
#endif
  paint.g-=poseId*2.;
  paintID=floor(paint.b*.5);paint.b-=paintID*2.;
  batchID=stock.x;sheetID=sheet;
  bool slab=stock.y>=32.;
  if(pass==12)paintID=stock.x;
#ifdef LIVE_RENDERING
  grade=slab?0.:stock.y;
#else
  if(pass==0){
   // The grade changes diffuse reflectance and the brightness of diffuse
   // fill. Specular highlights retain their physical direction.
   float grade=slab?0.:stock.y;
   ${finishSampling}
  }
#endif
  // Local coordinates come directly from the unit concrete box.
  localStation=slab?vec3(position.x+.5,stock.y-31.,position.z+.5):vec3(0.);
  if(sheetID==-1.)localStation=vec3(position.x,0.,position.z);
  if(excludeMoving&&((poseId>=32.&&poseId<=37.)||(poseId>=52.&&poseId<=58.))){
   gl_Position=vec4(2.,2.,2.,1.);return;
  }
  if(poseId>=40.&&poseId<=87.)dimension(wp,wn,int(poseId),localStation);
  if(poseId==97.)wp.y+=tideHeight(wp.xz,coast(vec2(0.)));
  if(poseId>=40.)assemble(wp,wn,int(poseId));
  if(poseId>=100.&&poseId<256.&&pass==0&&time!=0.){
   vec4 tree=texelFetch(profileMap,ivec2(0,int(poseId)),0);
   if(tree.z>2.)crownWind(wp,wn,tree);
  }
  moveUnit(wp,wn,poseId);
#ifdef GROUND_BAKE
  bool paving=(poseId>=90.&&poseId<=95.)||(slab&&poseId<32.);
  if(poseId!=97.&&!paving){gl_Position=vec4(2.,2.,2.,1.);return;}
  gl_Position=vec4(wp.xz/2500.,.9-wp.y*.006,1.);
#else
  if(pass==1||pass==2){
    vec2 uv=wp.xz+(pass==1?sunlight*wp.y:vec2(0));
    gl_Position=vec4(uv/1550.,.9-wp.y*.006,1.);
  }else gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
#endif
 }
#endif
 `,
  fragmentShader: `
 varying vec3 wp,wn,localStation;
 flat varying vec3 paint;
 flat varying float paintID,bushID,batchID;
#ifdef TERRAIN_ONLY
 const float finish=0.,poseId=97.,sheetID=0.;
#elif defined(VEGETATION_ONLY)
 const float finish=0.,poseId=100.;
 flat varying float sheetID;
#elif defined(FIXED_STRUCTURE_POSE)
 const float poseId=FIXED_STRUCTURE_POSE;
 flat varying float finish,sheetID;
#else
 flat varying float finish,poseId,sheetID;
#endif
#ifdef LIVE_RENDERING
#ifdef GROUND_BAKE
 const bool realtimeRendering=false;
#else
 const bool realtimeRendering=true;
#endif
 const int pass=0;
 flat varying float grade;
 uniform highp sampler2D samples,temperMap;
#else
 const bool realtimeRendering=false;
 uniform int pass;
 flat varying vec4 pigment,response,polish,scatterGain,reflectionGain,temper;
 flat varying vec4 ageing,interreflection,anisotropy;
#endif
 uniform vec2 sunlight,intensity;
 uniform float time;
 uniform vec4 coating[20],climate[32],spectrum[12];
 uniform sampler2D shadows,heights,unitShadows;
 uniform bool drawUnitShadows;
#ifdef LIVE_RENDERING
 uniform sampler2D shadowTiles;
 uniform highp sampler2DShadow sunDepth,unitDepth;
#endif
#if defined(LIVE_RENDERING) && !defined(GROUND_BAKE)
 uniform sampler2D terrainLightMap;
 uniform bool terrainLightReady;
#endif
${noiseGlsl} float fb(vec2 p){
  mat2 r=mat2(1.63,1.22,-1.22,1.63);
  float a=n2(p)*.5;p=r*p;
  a+=.26*n2(p);p=r*p;
  if(realtimeRendering)return a+.12;
  a+=.15*n2(p);return a+.09*n2(r*p);
 }
 float unpackH(vec4 a){return dot(a.rg,vec2(255.,1.))-12.;}
#ifdef RAPID_MATERIAL
 float filteredSun(vec3 p,vec3 n,float bias){
  p+=n*.58+vec3(-sunlight.x,1.,-sunlight.y)*bias;
  vec2 uv=(p.xz+sunlight*p.y)/3100.+.5;
  if(max(abs(uv.x-.5),abs(uv.y-.5))>.498)return 1.;
  float depth=.95-.003*(p.y+.56);
  vec3 at=vec3(uv,depth);
  float width=mix(.00027,.00082,1.-smoothstep(2.,45.,p.y));
  float beam=texture(sunDepth,at);
  beam+=texture(sunDepth,at+vec3(width,.58*width,0.));
  beam+=texture(sunDepth,at+vec3(-.72*width,-width,0.));
  return beam/3.;
 }
#endif
 float shadow(vec3 p,vec3 normal,float heightBias){
  p+=vec3(-sunlight.x,1.,-sunlight.y)*heightBias;
  p+=normal*(.56+.21*climate[31].x);
  vec2 uv=(p.xz+sunlight*p.y)/3100.+.5;
  if(max(abs(uv.x-.5),abs(uv.y-.5))>.498)return 1.;
#ifdef STRUCTURES_ONLY
  vec4 center=texture2D(shadows,uv);
  float lift=max(0.,unpackH(center)-p.y);
  float blocker=float(center.b*255.>=39.5&&center.b*255.<87.5);
  float radius=clamp(1.7+lift*mix(.066,.031,blocker),1.7,7.4)/3100.;
  float depth=.95-.003*(p.y+.49+.22*climate[31].z);
  float centerBeam=texture(sunDepth,vec3(uv,depth));
  float sideA=texture(sunDepth,vec3(uv+vec2(.86,.51)*radius,depth));
  float sideB=texture(sunDepth,vec3(uv-vec2(.51,.86)*radius,depth));
  return .4*centerBeam+.3*(sideA+sideB);
#else
  if(realtimeRendering){
   vec4 center=texture2D(shadows,uv);
   float lift=max(0.,unpackH(center)-p.y);
   float blocker=float(center.b*255.>=39.5&&center.b*255.<87.5);
   float radius=clamp(1.7+lift*mix(.066,.031,blocker),1.7,7.4)/3100.;
   float delta=p.y+.49+.22*climate[31].z;
   vec2 offset=vec2(.86,.51)*radius;
   float sum=smoothstep(-.8,.38,delta-unpackH(center));
   for(int i=0;i<5;i++){
    sum+=smoothstep(-.8,.38,delta-unpackH(texture2D(shadows,uv+offset)));
    offset=mat2(.309,.951,-.951,.309)*offset;
   }
   return sum/6.;
  }
  float lit=0.,blocker=0.,blockCount=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   float h=unpackH(texture2D(shadows,uv+vec2(float(i),float(j))/4096.));
   float v=smoothstep(-.8,.38,p.y+.49+.22*climate[31].z-h);
   blocker+=(1.-v)*max(0.,h-p.y);
   blockCount+=1.-v;
   lit+=v;
  }
  // Test the other side of a shadow boundary too. A receiver just
  // outside the umbra only sees a fraction of the finite sun disc.
  if(lit>1.){
   vec2 seek=vec2(.996,.086);
   for(int i=0;i<8;i++){
    float s=i<4?2.45:5.48;
    float h=unpackH(texture2D(shadows,uv+seek*s/3100.));
    float high=smoothstep(12.*s,18.*s,h-p.y);
    blocker+=high*max(0.,h-p.y);
    blockCount+=high;
    seek=mat2(-.192,.981,-.981,-.192)*seek;
   }
  }
  if(blockCount<.01)return lit/9.;
  // Penumbrae widen on all receivers, including vertical cladding.
  // Use separation from the blocker and keep contact shadows sharp.
  float radius=clamp((.054+.027*climate[31].y)*blocker/blockCount,.95,9.);
  // Steel stack edges cast a much narrower penumbra on the hardstand
  // than the semitransparent crowns of the surrounding grove.
  if(p.y<2.&&poseId!=90.){
   float caster=floor(texture2D(shadows,uv).b*255.+.5);
   if(caster>=40.&&caster<=87.){
    float width=poseId==94.?.019:.031;
    radius=min(radius,max(.95,width*blocker/blockCount));
   }
  }
  if(radius<1.)return lit/9.;
  vec2 dir=vec2(.41,.912);
  float soft=0.;
  for(int i=0;i<18;i++){
   float s=radius*sqrt((float(i)+.5)/18.);
   float h=unpackH(texture2D(shadows,uv+dir*s/3100.));
   soft+=smoothstep(-.8,.38,p.y+.49+.22*climate[31].z-h);
   dir=mat2(-.737,.676,-.676,-.737)*dir;
  }
  return mix(lit/9.,soft/18.,smoothstep(1.,2.85,radius));
#endif
 }
 float movingShadow(vec3 p,vec3 normal){
  p+=normal*.68;
  vec2 uv=(p.xz+sunlight*p.y)/3100.+.5;
  if(max(abs(uv.x-.5),abs(uv.y-.5))>.498)return 1.;
#ifdef LIVE_RENDERING
  if(texture2D(shadowTiles,uv).r==0.)return 1.;
  return texture(unitDepth,vec3(uv,.95-.003*(p.y+.60)));
#else
  vec2 size=vec2(textureSize(unitShadows,0));
  vec2 texel=uv*size-.5;
  vec2 weight=fract(texel);
  vec2 corner=(floor(texel)+.5)/size;
  vec2 delta=1./size;
  vec4 height=vec4(unpackH(texture2D(unitShadows,corner)),
   unpackH(texture2D(unitShadows,corner+vec2(delta.x,0.))),
   unpackH(texture2D(unitShadows,corner+vec2(0.,delta.y))),
   unpackH(texture2D(unitShadows,corner+delta)));
  vec4 lit=smoothstep(vec4(-.72),vec4(.45),p.y+.6-height);
  return mix(mix(lit.x,lit.y,weight.x),mix(lit.z,lit.w,weight.x),weight.y);
#endif
 }
 float ao(vec3 p,vec3 normal){
  float occ=0.;
  vec2 offset=vec2(1.,0.);
#ifdef RAPID_MATERIAL
  const int probes=3;
#elif defined(STRUCTURES_ONLY)
  const int probes=4;
#else
  int probes=realtimeRendering?6:14;
#endif
  for(int i=0;i<probes;i++){
   float r=1.3+float(i*i)*(probes==3?6.6:probes==4?4.25:realtimeRendering?1.62:.24);
   vec2 d=offset*r;
   float h=unpackH(texture2D(heights,.5+(p.xz+d+normal.xz*2.)/3100.))-p.y;
   float side=clamp(dot(normal.xz,offset)*1.5+max(normal.y,.08),0.,1.);
   occ+=side*smoothstep(.04,1.3,h/r);
   offset=mat2(-.737,.676,-.676,-.737)*offset;
  }
  return max(.21,1.-occ*(.093+climate[31].w*.034)*(14./float(probes)));
 }
 ${oceanFieldGlsl}${oceanRippleGlsl}
 ${terrainGlsl}
${lacquerGlsl}
${yardGlsl}
 ${alloyGlsl}${panelsGlsl}
#ifdef RAPID_MATERIAL
 ${realtimeMaterialGlsl}
#endif
 float fissure(vec2 p){
  vec2 id=floor(p),f=fract(p);
  float a=6.,b=6.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   vec2 q=vec2(float(i),float(j));
   vec2 dist=q+vec2(hash2(id+q),hash2(id+q+23.4))-f;
   float d=dot(dist,dist);
   b=min(b,max(a,d));a=min(a,d);
  }
  return 1.-smoothstep(.006,.035,b-a);
 }
 void main(){
#ifdef STRUCTURES_ONLY
  const bool pavingFinish=false;
#else
  bool pavingFinish=poseId>=90.&&poseId<=95.;
#endif
  if((pass>=15&&pass<=22)&&!pavingFinish&&(poseId<40.||poseId>87.)){gl_FragColor=vec4(0.);return;}
  if(pass==24){
   float id=poseId>=40.&&poseId<=87.?0.:floor(localStation.y+.5);
   gl_FragColor=vec4(mod(id,256.)/255.,floor(id/256.)/255.,localStation.xz);return;
  }
  if(pass==23){
   float panel=max(0.,sheetID);
   gl_FragColor=vec4(mod(panel,256.)/255.,floor(panel/256.)/255.,poseId/255.,1.);return;
  }
  if(pass==13){gl_FragColor=vec4(localStation,poseId/255.);return;}
  if(pass==14){
   float beach=poseId==97.?coast(vec2(0.))/.70:0.;
   gl_FragColor=vec4((beach+255.)/510.,poseId/255.,wp.y/255.,1.);return;
  }
  if(pass==10){
   vec2 lm=(wp.xz+sunlight*wp.y)/3100.+.5;
   vec4 hit=texture2D(shadows,lm);
   float interval=unpackH(hit)-wp.y;
   gl_FragColor=vec4(poseId/255.,interval>2.?hit.b:0.,max(wp.y,0.)/255.,1.);
   return;
  }
  if(pass==9){gl_FragColor=vec4(mod(bushID,256.)/255.,floor(bushID/256.)/255.,wp.y/255.,1.);return;}
  if(pass==8){gl_FragColor=vec4(localStation,1.);return;}
  if(pass==6||pass==12){gl_FragColor=vec4(mod(paintID,256.)/255.,floor(paintID/256.)/255.,poseId/255.,1.);return;}
  if(pass==3){gl_FragColor=vec4(poseId/255.,wp.y/260.,1.,1.);return;}
  if(pass==5){gl_FragColor=vec4(paint.rg,wp.y/255.,1.);return;}
  if(pass==4){
   vec3 norm=normalize(wn);
   vec3 eyeRay=normalize(cameraPosition-wp);
   if(dot(norm,eyeRay)<0.)norm=-norm;
   gl_FragColor=vec4(poseId/255.,norm.y*.5+.5,paint.b,1.);
   return;
  }
  if(pass==1||pass==2){
   float h=clamp(wp.y+12.,0.,255.);
   // The top-down elevation pass doubles as a coarse reflectance cache.
   // Pack base luminance and the cool/warm balance in the spare channels.
   float brightness=dot(paint,vec3(.23,.66,.11));
   gl_FragColor=vec4(floor(h)/255.,fract(h),pass==1?poseId/255.:brightness,.5+.5*(paint.b-paint.r));
   return;
  }
  vec3 n=normalize(wn);
  vec3 eye=normalize(cameraPosition-wp);
  if(dot(n,eye)<0.)n=-n;
  vec2 p=vec2(1024.,576.)+vec2(.70710678*(wp.x-wp.z),.35355339*(wp.x+wp.z));
  vec2 uv=wp.xz+wp.y*vec2(.693,1.22);
  float h=wp.y;
  float grain=hash2(floor(uv*1.45));
  float grit=fb(uv*.38),wash=fb(uv*.021);
  float d=0.;
  vec3 facet=cross(dFdx(wp),dFdy(wp));
#if defined(TERRAIN_ONLY)
  const bool terrainSurface=true;
#elif defined(LIVE_RENDERING) && !defined(GROUND_BAKE)
  const bool terrainSurface=false;
#else
  bool terrainSurface=poseId==97.;
#endif
  if(pass==7){
    float category=7.;
    if(poseId==97.)category=coast(p)<0.?0.:1.;
    else if(finish==0.&&paint.g>paint.b*1.27&&paint.g>paint.r*.96)category=h<26.?2.:3.;
    else if(poseId>=90.&&poseId<=92.)category=4.;
    else if(poseId>=93.&&poseId<=95.)category=5.;
    else category=6.;
    gl_FragColor=vec4(category/255.,poseId/255.,wp.y/255.,1.);return;
  }
#ifdef STRUCTURES_ONLY
  const bool floorSurface=false;
#else
  bool floorSurface=(pavingFinish||(localStation.y>.5&&poseId<32.))&&n.y>.85&&h<2.6;
#endif
  if(terrainSurface){
    d=coast(p);
    if(abs(facet.y)>.0001)n=normalize(facet*sign(facet.y));
#ifdef GROUND_BAKE
    if(d<0.)discard;
#else
    if(d<0.){gl_FragColor=vec4(water(p,d,grain),1.);return;}
#endif
  }
#ifdef GROUND_BAKE
  if(!terrainSurface&&!floorSurface)discard;
  eye=vec3(0.,1.,0.);
#elif defined(LIVE_RENDERING)
  if((terrainSurface||floorSurface)&&terrainLightReady&&all(lessThan(abs(wp.xz),vec2(2497.)))){
   vec4 lit=texture2D(terrainLightMap,wp.xz/5000.+.5);
   float start=terrainSurface?.125:.625;
   if(lit.a>=start-.001&&lit.a<=start+.376){
    float sun=clamp((lit.a-start)/.375,0.,1.);
    float unit=drawUnitShadows?movingShadow(wp,n):1.;
    vec3 rgb=lit.rgb*(1.-.52*max(0.,sun-unit));
    rgb+=.014*(grain-.5);
    gl_FragColor=vec4(rgb,1.);return;
   }
  }
#ifdef TERRAIN_ONLY
  {
   float cover;
   vec3 soil=surfaceSoil(p,d,grit,wash,grain,cover);
   vec3 sunDirection=normalize(vec3(-sunlight.x,1.,-sunlight.y));
   float lit=shadow(wp,n,0.);
   gl_FragColor=vec4(soil*(.56+.48*sqrt(lit*max(0.,dot(n,sunDirection)))),1.);
   return;
  }
#endif
#endif
#ifdef RAPID_MATERIAL
  gl_FragColor=vec4(realtimeMaterial(n,eye,grain,grit,wash),1.);
  return;
#endif
#ifdef LIVE_RENDERING
  vec4 pigment,response,polish,scatterGain,reflectionGain,temper;
  vec4 ageing,interreflection,anisotropy;
  ${finishSampling}
#endif
  bool broadLeaf=sheetID==-1.;
  float sun=shadow(wp,n,broadLeaf?1.9:0.);
#ifndef GROUND_BAKE
  if(drawUnitShadows&&sun>.01) sun=min(sun,movingShadow(wp,n));
#endif
  float ambient=ao(wp,n);
  float nearShade=1.;
  if(wp.y<12.){
   vec2 axis=vec2(1.,0.);
   int probes=realtimeRendering?6:12;
   for(int i=0;i<probes;i++){
    float s=unpackH(texture2D(heights,.5+(wp.xz+axis*(5.+float(i)*(realtimeRendering?2.6:1.3)))/3100.));
    nearShade-=.067*(12./float(probes))*smoothstep(wp.y+4.,wp.y+23.,s);
    axis=mat2(-.737,.676,-.676,-.737)*axis;
   }
   ambient*=nearShade;
  }
  vec3 albedo=paint;
  bool alloy=finish>0.5&&finish<5.5;
  if(finish==1.)albedo*=vec3(.76,.755,.745);
  if(finish==2.)albedo=albedo*1.03+vec3(.054,.077,.102);
  if(finish==3.)albedo=albedo*.87+vec3(.033,.043,.063);
  if(finish==4.)albedo=albedo*.84+.035;
  if(finish==5.)albedo*=vec3(1.05,1.12,1.16);
  if(finish==6.)albedo=vec3(.728,.703,.667);
  
  vec3 L=normalize(vec3(-sunlight.x,1.,-sunlight.y));
  float gloss=0.;
  float sky=max(.0,n.y);
  float scatter=0.;
#ifdef STRUCTURES_ONLY
  const bool plant=false;
#else
  bool plant=!terrainSurface&&finish==0.&&paint.g>paint.b*1.27&&paint.g>paint.r*.96;
#endif
  float grassiness=0.;
  if(terrainSurface){
    albedo=surfaceSoil(p,d,grit,wash,grain,grassiness);
    nearShade=mix(.37+.63*nearShade,nearShade,grassiness*.49);
    ambient=max(ambient,.28+.16*(1.-grassiness));
    // At midday the pale open beach reflects sky light under the
    // palms. Keep cast shadows separate from local occlusion by trunks.
    float sandFill=(1.-grassiness)*smoothstep(1100.,1320.,p.x)*(1.-smoothstep(319.,518.,p.y));
    ambient=mix(ambient,.93+.07*ambient,.58*sandFill);
    nearShade=mix(nearShade,1.,.51*sandFill);
    scatter=.031*grassiness;
  }else if(plant){
    int layer=h<26.?8:12;
    vec4 leaf0=climate[layer],leaf1=climate[layer+1],leaf2=climate[layer+2];
    albedo*=vec3(1.)+.18*leaf0.rgb;
    if(broadLeaf){
     vec2 surface=localStation.xz;
     float pigment=n2(surface*vec2(6.,17.));
     float mottling=n2(surface*vec2(16.,28.)+2.7*pigment);
     albedo*=1.04+.15*(pigment-.5)+.055*(mottling-.5);
    }else{
     albedo*=1.03+((grit-.5)*.93+(grain-.5)*.45)*(1.+.42*leaf0.w);
    }
    // Translucent leaves have a warm backlit edge, with broad sky fill
    // inside the canopy. Keep the low branch cores dark.
    float thin=smoothstep(.21,.51,paint.g);
    float translucency=smoothstep(.26,.82,-dot(n,L));
    scatter=.19+.25*thin+.29*translucency+.13*leaf1.x+.16*leaf1.y*thin+.18*leaf1.z*translucency;
    ambient=mix(ambient,.76,.34+.21*leaf1.w);
    nearShade=max(.52+.28*leaf2.x,nearShade);
    if(!broadLeaf)n=normalize(n+vec3(grit-.5,grain-.4,wash-.5)*(1.3+.7*leaf2.y));
    albedo*=1.+.16*leaf2.z*(1.-sun)+.17*leaf2.w*sun;
  }else if((h<3.1||finish==6.)&&n.y>.95){
    float dmg=fb(uv*.044);
    float crack=dmg>.49?fissure(uv/68.+.17*fb(uv*.10)+.04*grit):0.;
    albedo*=.69+.38*wash+.19*grit+.067*(grain-.5);
    float stains=fb(uv*.12+19.);
    albedo*=1.-.21*smoothstep(.48,.78,stains)*(1.-ambient);
    // Wide, low-frequency skylight occlusion around building footings.
    vec2 axisWide=vec2(1.,0.); float broad=0.;
    int probes=realtimeRendering?6:12;
    for(int j=0;j<probes;j++){
     float dist=17.+float(j)*(realtimeRendering?12.:6.);
     float sampleH=unpackH(texture2D(heights,.5+(wp.xz+dist*axisWide)/3100.));
     broad+=smoothstep(.07,1.3,(sampleH-h)/dist);
     axisWide=mat2(-.737,.676,-.676,-.737)*axisWide;
    }
    ambient*=max(.4,1.-broad*.060*(12./float(probes)));
    albedo*=1.-.24*(1.-smoothstep(.12,1.,ambient));
    albedo*=1.-.42*crack*smoothstep(.49,.67,dmg);
    if(h>.45&&paint.r<.70&&paint.b<.51){
     albedo*=1.-.12*smoothstep(.59,.72,dmg);
     albedo*=1.-.06*smoothstep(.75,.95,cos(uv.x*.118));
    }
    albedo*=1.-.26*smoothstep(.67,.81,grit);
  }else{
    float wear=fb(uv*.09);
    albedo*=.67+wash*.38+grit*.22+.09*(grain-.5);
    vec2 joint=abs(fract(vec2(wp.x+wp.z,wp.y)/vec2(31.,21.))-.5);
    if(paint.b>paint.r*.92&&paint.b>.36){
      albedo*=1.-.075*smoothstep(.46,.5,max(joint.x,joint.y));
      albedo=mix(albedo,vec3(.31,.22,.13),smoothstep(.68,.86,wear)*.4);
    }
    albedo*=.68+.32*smoothstep(0.,24.,h);
    n=normalize(n+.095*vec3(grit-.5,wear-.5,grain-.5));
    gloss=alloy?.32:.28;
    if(alloy){
     // Flow follows the barrel vault from the high point to the eaves.
     if((poseId==41.||poseId==44.)&&paint.b>.72){
      vec2 roof=poseId==41.?wp.zx:wp.xz;
      float run=fb(roof*vec2(.56,.042)+wp.y*.014);
      float drips=smoothstep(.53,.82,run+.13*(wear-.5));
      albedo*=1.-.17*drips*(1.-smoothstep(.72,.99,sky));
     }
     float exposure=smoothstep(.15,.9,n.y);
     float streak=fb(vec2(uv.x*.88,uv.y*.035));
     float oxide=smoothstep(.56,.82,wear+.18*(streak-.5));
     albedo=mix(albedo,albedo*vec3(.68,.57,.45),oxide*(.55-.35*exposure));
     albedo*=.97+.1*(streak-.45);
    }
  }
  if(pass>=17&&pass<=22){gl_FragColor=sideCover(wp,n,pass-17);return;}
  if(pass==25){gl_FragColor=vec4(sun,ambient,grit,grain);return;}
  if(pass==15){gl_FragColor=lobeAngles(n,eye,L);return;}
  if(pass==16){gl_FragColor=lobeStrength(n,sun,ambient);return;}
  float diffuse=max(0.,dot(n,L));
  float fres=pow(1.-clamp(dot(n,eye),0.,1.),4.);
  vec3 irradiance=vec3(.207,.23,.269)*(.62+.52*sky)*ambient+vec3(.079,.067,.057)*ambient;
  irradiance*=intensity.y*(vec3(1.)+.165*climate[28].xyz);
  irradiance+=(vec3(1.67,1.47,1.19)+.2*climate[29].xyz)*intensity.x*sun*(diffuse+scatter)*(.63+.37*ambient);
  vec3 rgb=albedo*sqrt(irradiance)*sqrt(nearShade);
  rgb+=gloss*ambient*(.26*sky+fres)*vec3(.34,.40,.48);
  rgb+=gloss*vec3(1.,.96,.89)*sun*pow(max(dot(n,normalize(eye+L)),0.),49.)*1.46;
  if(alloy){
   vec3 reflection=reflect(-eye,n);
   float rim=smoothstep(.04,.40,reflection.y);
   float sheen=.095*rim+.14*fres;
   rgb+=vec3(.65,.79,1.)*sheen*ambient*(.5+.5*sun);
   rgb+=vec3(.027,.020,.013)*(1.-sky);
   float curve=smoothstep(.12,.77,sky)*(1.-smoothstep(.80,1.,sky));
   float bare=smoothstep(.34,.79,paint.b);
   rgb+=curve*bare*vec3(.076,.112,.156)*ambient;
   if(finish==2.||finish==3.){
    rgb*=.86+.14*smoothstep(3.,25.,h);
    rgb+=vec3(.007,.015,.029)*(1.-sky);
   }
   if(finish==5.)rgb*=vec3(.89,.94,1.);
   rgb=min(rgb,vec3(.68))+.32*(1.-exp(-max(rgb-.68,vec3(0.))*3.1));
   
  }
  // Reflect the sky only where the reflected ray clears the neighbouring
  // roofline. Use the same height field as the indirect diffuse pass.
  bool industrial=(poseId>=41.&&poseId<=50.)||(poseId>=65.&&poseId<=67.)||poseId==78.||poseId==79.;
  float clearance=1.,bounced=0.;
  vec3 bounceColor=vec3(0.);
  if(industrial && h>3.){
   vec3 ray=reflect(-eye,n);
   float visibility=1.;
#ifdef STRUCTURES_ONLY
   const int reflectionProbes=4;
   const float spacing=5.96;
#else
   const int reflectionProbes=6;
   const float spacing=2.65;
#endif
   for(int i=1;i<=reflectionProbes;i++){
    float r=2.+float(i*i)*spacing;
    vec3 hit=wp+1.6*n+ray*r;
    vec4 probe=texture2D(heights,.5+hit.xz/3100.);
    float depth=unpackH(probe)-hit.y;
    float occluded=smoothstep(-.19,.25,depth/r);
    float crossing=occluded*visibility;
    float warmth=1.-2.*probe.a;
    bounceColor+=vec3(probe.b+.66*warmth,probe.b,probe.b-.34*warmth)*crossing;
    bounced+=crossing*(probe.b-.37);
    visibility=min(visibility,1.-occluded);
   }
   clearance=visibility;
   float polished=smoothstep(.35,.8,paint.b);
   float rough=clamp(.51-.20*polished+.10*(hash2(floor(wp.xz/26.))-.5)+.13*(grit-.5)+.095*(wash-.5),.18,.59);
   vec3 halfway=normalize(eye+L);
   float nh=max(0.,dot(n,halfway));
   float nv=max(.02,dot(n,eye));
   float a2=rough*rough*rough*rough;
   float d=nh*nh*(a2-1.)+1.;
   float ggx=a2/(3.14159*d*d);
   float k=.125*(rough+1.)*(rough+1.);
   float vis=diffuse/(max(.001,mix(nv,1.,k)*mix(diffuse,1.,k)));
   float f0=.04+.24*polished;
   float F=mix(f0,1.,pow(1.-clamp(dot(eye,halfway),0.,1.),5.));
   float spec=ggx*F*.25*vis*sun;
   float horizon=1.-smoothstep(.0,.48,abs(ray.y-.16));
   vec3 env=mix(vec3(.13,.105,.08),vec3(.40,.58,.88),smoothstep(-.2,.46,ray.y));
   env+=horizon*vec3(.42,.39,.33);
   rgb*=1.-(.036+.03*polished)*(1.-visibility)*(.55+.45*(1.-sky));
   rgb+=env*(.016+.027*polished+.15*fres)*visibility*ambient;
   rgb+=bounceColor*(.023+.065*fres)*ambient*polished;
   rgb+=vec3(1.,.945,.84)*(.32*spec/(1.+spec));
  }
  // Diffuse bounce from the concrete and directional skylight on curved
  // sheet metal. The coefficients are shared by each family of finishes.
  if(poseId>0.){
   float enamel=1.-smoothstep(.26,.65,paint.b);
   float chrome=smoothstep(.57,.84,paint.b);
   float up=smoothstep(.06,.68,sky);
   float crown=smoothstep(.81,.985,sky);
   float skyLight=up*(1.-crown*.46);
   vec3 bounce=vec3(.070,.065,.056)*(.62+.38*ambient);
   vec3 skyTint=vec3(.64,.82,1.);
   if(poseId==41.){
    rgb+=enamel*bounce+chrome*up*vec3(.105,.12,.128);
   }else if(poseId==43.){
    rgb+=bounce*vec3(.80,.59,.39)*(1.-chrome)+skyTint*crown*.12;
   }else if(poseId>=44.&&poseId<=47.){
    rgb+=bounce*(.43+.75*enamel)-chrome*(1.-crown)*vec3(.074,.073,.064);
    if(poseId==44.&&paint.r>.80&&paint.g>.42&&paint.b<.32)
     rgb+=vec3(.21,.125,.024)*sky;
   }else if(poseId==48.||poseId==50.){
    rgb+=bounce*enamel*.75;
    rgb*=1.-chrome*up*vec3(.15,.21,.23);
   }else if(poseId>=52.&&poseId<=58.){
    rgb+=bounce*(1.-up)*(.48+enamel);
    if(poseId<=54.)rgb-=up*chrome*vec3(.082,.091,.112);
    if(poseId>=57.)rgb+=.83*bounce*(1.-up)+.029*skyTint;
   }else if(poseId==65.||poseId==66.){
    rgb+=.84*bounce*(1.-chrome*up)-.048*chrome*up;
   }else if(poseId==67.){
    rgb+=bounce*vec3(1.3,.85,.58)*(1.-up)-chrome*up*vec3(.071,.098,.123);
   }else if(poseId==78.||poseId==79.){
    rgb+=bounce*(.18+.92*enamel);
    rgb+=chrome*skyLight*skyTint*(poseId==79.?.125:.062);
    rgb-=chrome*(1.-up)*.073;
   }else if(poseId>=83.&&poseId<=87.){
    rgb+=bounce*(.63+enamel)+.054*skyTint*up;
    rgb-=chrome*up*.097;
   }
  }
  if(plant&&h>=-1.6){
   vec4 leaf3=climate[h<26.?11:15];
   float blade=smoothstep(.22,.62,paint.g);
   rgb+=.071*(rgb-.228);
   rgb+=sun*vec3(.073,.075,.062)*smoothstep(.22,.5,paint.g);
   // Light scattered by the cuticle and the pale edge of each leaf.
   float bladeShine=pow(max(0.,dot(n,normalize(eye+L))),5.);
   rgb+=vec3(.25,.28,.19)*sun*bladeShine*blade*smoothstep(29.,71.,h);
   rgb+=(vec3(.099,.087,.061)+.053*leaf3.rgb)*(.23+.77*ambient);
   rgb+=vec3(.21,.198,.16)*blade*sun*(.13+.87*fres)*(1.+.58*leaf3.w);
   float tips=smoothstep(47.,109.,h);
   rgb*=1.-tips*vec3(.19,.168,.13);
   float leafLobe=max(0.,dot(n,normalize(eye+L)));
   float spread=clamp(fwidth(leafLobe)*3.,0.,.75);
   float wax=pow(leafLobe,mix(11.,6.,spread))*(1.-spread*.70);
   rgb+=tips*sun*wax*vec3(.34,.38,.26);
  }
  if(plant&&h>14.){
   float tip=smoothstep(64.,113.,h);
   float glint=pow(max(0.,dot(n,normalize(vec3(-.24,.963,.11)))),8.);
   rgb+=vec3(.13,.15,.10)*tip*glint*sun;
   rgb-=vec3(.018,.015,.013)*(1.-sun);
  }
  if(h<12.&&h> -1.6&&(poseId==0.||poseId>=100.)&&paint.r<.52&&paint.b<.3){
   rgb+=vec3(.079,.058,.031)*(1.-nearShade);
  }
  if(terrainSurface){
   float root=(1.-smoothstep(.07,.53,ambient));
   rgb+=vec3(.108,.083,.051)*root;
   float warmth=smoothstep(125.,598.,p.y);
   rgb+=grassiness*vec3(.021,.021,.015)*warmth;
   float wetShore=(1.-smoothstep(8.,61.,d))*smoothstep(200.,420.,wp.x);
   rgb+=vec3(.057,.048,.045)*wetShore;
   rgb+=vec3(.039,.015,.022)*(1.-grassiness)*smoothstep(532.,859.,p.y);
   rgb+=vec3(.029,.026,.015)*grassiness*sun*smoothstep(330.,590.,p.y)*(1.-smoothstep(692.,848.,p.y));
   rgb+=climate[7].xyz*grassiness*(.076-.032*sun);
   rgb+=climate[7].w*.073*(1.-grassiness)*(1.-sun);
   rgb+=grassiness*vec3(.077,.071,.044)*smoothstep(.34,.77,grit)*sun;
   rgb+=(1.-grassiness)*vec3(.069,.052,.025)*(1.-smoothstep(330.,540.,p.y));
    // At low tide the waterlogged sand carries the blue of the sky.
    // An exposed spit wraps around the lee of the headland.
    vec2 beach=islandAxes(wp.xz);
    float lee=smoothstep(360.,670.,beach.y);
    float exposed=smoothstep(572.,640.,beach.x)*(1.-smoothstep(657.,758.,beach.x));
    float washLine=1.-smoothstep(1.,46.,d);
    float upper=smoothstep(19.,48.,d)*(1.-smoothstep(68.,126.,d));
    vec3 tideLight=vec3(-.081,-.037,.017)*washLine+vec3(.036,.015,.048)*upper;
    tideLight-=vec3(.029,.024,.038)*(1.-smoothstep(1.,9.,d));
    float damp=smoothstep(702.,812.,beach.x)*(1.-smoothstep(863.,959.,beach.x));
    vec3 south=vec3(.332,.295,.259)*exposed*(1.-smoothstep(12.,61.,d));
    south-=vec3(.076,.064,.06)*damp*(1.-smoothstep(66.,128.,d));
    south+=vec3(.017,.018,.048)*washLine;
    south+=vec3(.115,.101,.084)*smoothstep(938.,1046.,beach.x)*(1.-smoothstep(24.,88.,d));
    south-=vec3(.053,.046,.039)*damp*(1.-smoothstep(6.,31.,d));
    south-=vec3(.048,.043,.039)*smoothstep(54.,78.,d)*(1.-smoothstep(96.,123.,d));
    south+=vec3(.028,.021,.029)*smoothstep(12.,35.,d)*(1.-smoothstep(53.,79.,d));
    south-=vec3(.043,.027,.019)*(1.-smoothstep(.2,6.,d));
    // The ridges catch the sun at low angles. The coarser slope is
    // interrupted by small scoops, even at the edge of the wet band.
    float ridge=fb(vec2(.092*beach.x,.17*(beach.y-.38*beach.x))+.67*wash);
    float pits=smoothstep(.57,.84,ridge+.21*(grain-.5));
    float sandDetail=.097*(ridge-.465)-.083*(pits-.09)+.046*(grain-.5);
    rgb+=(mix(tideLight,south,lee)+(.53+.55*lee)*sandDetail*sun)*(1.-grassiness);

  }
  if(h>.3&&h<.55&&n.y>.95&&(poseId==0.||poseId>=90.&&poseId<=92.)){
   // Silt collects at expansion joints and in the wheel paths left by
   // carts as they turn from the access road onto the concrete apron.
   vec2 axis=wp.xz*.70710678+vec2(1088.,64.);
   float oxide=fb(uv*.089-18.);
   float drying=fb(uv*.032+oxide*2.);
   float outcrop=smoothstep(.50,.76,oxide*.7+grit*.3);
   float track=0.;
   if(axis.x>1200.){
    float arc=length((axis-vec2(1377.,282.))*vec2(.97,1.));
    float path=abs(abs(arc-110.)-15.);
    float wear=abs(abs(axis.x-1321.-9.*sin(axis.y*.012))-15.4);
    float along=abs(abs(axis.x-1242.+7.*sin(axis.y*.014))-14.);
    track=(1.-smoothstep(2.,6.,path))*smoothstep(1282.,1320.,axis.x);
    track=max(track,1.-smoothstep(1.,5.,min(wear,along)));
    track*=smoothstep(.37,.68,drying);
   }
   float soil=(.34+.64*drying)*(1.-ambient);
   rgb+=vec3(.072,.055,.036)*(oxide-.46);
   rgb-=vec3(.055,.058,.061)*(outcrop*(.48+soil)+track);
   rgb*=1.-.048*smoothstep(.46,.79,drying)*soil;
   rgb+=.041*(grain-.5);
   if(poseId==90.)rgb+=vec3(.018,.021,.022)+.009*sun;
  }
  if(poseId==93.){
   rgb*=vec3(1.09,1.083,1.063);
   rgb+=.028*sky;
  }
  if(poseId==94.){
   float pool=roadWear(p,grit,grain);
   float residue=fb(wp.xz*.052+.73*wash);
   if(paint.r>.7&&paint.g>.588&&n.y>.7)rgb+=vec3(.118,.107,.079)*smoothstep(.2,.72,residue);
   if(paint.r>.55&&paint.r<.69)rgb+=.055*(residue-.51)+.002;
   vec3 stone=vec3(.20,.177,.149)*(.64+.55*grit+.20*grain);
   float wet=(1.-smoothstep(520.,780.,p.x))*smoothstep(.14,.83,pool);
   float reflectance=.24+.69*pow(1.-clamp(dot(n,eye),0.,1.),3.);
   stone+=wet*reflectance*vec3(.284,.46,.66)*(.76+.57*grit);
   rgb=mix(rgb+vec3(.018,.024,.031),stone,pool);
   vec2 axis=wp.xz*.70710678+vec2(1088.,64.);
   if(axis.y< -309.&&n.y>.8){
    float split=roadFault(axis,grit);
    rgb*=1.-split*(.33+.14*grit)*(1.-.73*pool);
   }
  }
  if(poseId>=90.&&poseId<=92.){
   // Secondary bounce inside covered aprons, cool shadow and warmer sun.
   float occluded=1.-smoothstep(.06,.68,ambient);
   rgb+=vec3(.115,.107,.09)*occluded;
   rgb-=vec3(.055,.042,.047)*(1.-sun)*(1.-occluded);
   if(poseId==92.)rgb+=vec3(.048,.068,.071)*sun;
   if(poseId==91.)rgb-=vec3(.049,.021,.014)*sun;
   if(poseId==90.)rgb+=vec3(-.004,.012,.029)*sun;
  }
  if(poseId>=90.&&poseId<=95.&&!plant){
   int paving=poseId<=92.?16:20;
   vec4 tint=climate[paving],skylight=climate[paving+1],age=climate[paving+2],dust=climate[paving+3];
   rgb+=tint.rgb*.072*sun+skylight.rgb*.084*(1.-sun);
   rgb+=tint.w*.085*(1.-ambient)+skylight.w*.093*(1.-nearShade);
   rgb+=age.x*(wash-.5)*.21+age.y*(grit-.5)*.13+age.z*(grain-.5)*.057;
   rgb+=age.w*(rgb-.48)*.14;
   rgb+=dust.rgb*.07*smoothstep(-381.,564.,wp.x)+dust.w*.061*smoothstep(-420.,231.,wp.z);
  }
  if(h>.3&&h<1.&&n.y>.95&&!plant&&(poseId==0.||poseId>=90.&&poseId<=92.||poseId==94.))
   rgb=yardWear(rgb,grain,grit,wash,ambient,sun);
  if(poseId==40.)rgb=rgb*.7+vec3(.067,.062,.051);
  // White powder-coated trim has a narrower glint than the painted panels.
  if(poseId==57.||poseId==58.||poseId==78.||poseId==43.){
   float enamelBlue=smoothstep(.04,.19,paint.b-paint.r);
   float lip=pow(max(0.,dot(n,normalize(eye+L))),128.);
   float rimLight=.074*lip+.088*pow(1.-clamp(dot(n,eye),0.,1.),2.);
   rgb+=vec3(.88,.96,1.)*rimLight*sun*ambient;
   rgb+=vec3(-.007,.003,.026)*sky*enamelBlue;
   if(poseId==78.)rgb+=vec3(-.026,.004,.046)*smoothstep(.38,.75,paint.b)*sky;
   if(poseId==57.||poseId==58.){
    rgb*=.86+.14*sky;
    rgb+=.096*sun*sky*sky*vec3(1.,.89,.71);
   }
   if(poseId==43.)rgb+=vec3(.13,.095,.044)*sky*sky*sun;
  }
  if(industrial && h>3.){
   float enamelBlue=smoothstep(.04,.21,paint.b-paint.r);
   float metal=smoothstep(.51,.81,paint.b);
   float roll=smoothstep(.1,.55,sky)*(1.-smoothstep(.955,.999,sky));
   if(poseId==41.){
    rgb+=metal*roll*vec3(.084,.066,.034);
    rgb-=vec3(.022,.023,.023)*(1.-smoothstep(.06,.68,sky));
   }
   if(poseId==44.){
    rgb+=roll*smoothstep(.58,.88,sky)*vec3(.024,.043,.062);
    rgb-=.012*(1.-sky);
   }
   if(poseId==78.)rgb+=vec3(-.03,-.007,.03)*enamelBlue;
   if(poseId==43.)rgb+=smoothstep(.16,.42,paint.r-paint.b)*vec3(.036,-.007,-.049);
   rgb-=.025*metal*sky;
   int family=poseId<=44.?int(poseId)-41:poseId<=47.?4:poseId<=50.?5:
              poseId<=66.?6:poseId==67.?7:poseId==78.?8:9;
   vec4 indirect=coating[2*family],direct=coating[2*family+1];
   float vertical=1.-smoothstep(.10,.64,sky);
   // Ground bounce, sky return on curved sheet, diffuse reflectance of
   // raised trim and amount of light reaching the self-shadowed recesses.
   rgb+=indirect.x*vertical*vec3(1.,.94,.84)*(.45+.55*ambient);
   rgb+=indirect.y*roll*metal*vec3(.86,.95,1.);
   rgb+=indirect.z*sky*sky*metal;
   rgb+=indirect.w*(1.-ambient);
   rgb+=direct.x*sky*(1.-metal);
   rgb+=direct.y*enamelBlue*vec3(.50,.76,1.);
   rgb+=direct.z*min(1.,sun*diffuse*2.5)*albedo;
   rgb+=direct.w*metal*vec3(1.,.12,-.88);
   if(poseId==41.){
    float ridge=smoothstep(141.,146.,h);
    // At grazing angles a sunlit panel reflects less diffuse skylight.
    // Keep contrast between the raised seams and the zinc as the sun
    // comes into view on the opposite side of the curved shell.
    float exposed=sun*smoothstep(.22,.77,diffuse)*metal;
    rgb-=exposed*(vec3(.061,.074,.081)*roll+vec3(.067,.080,.086)*sky);
    rgb+=ridge*enamelBlue*sky*vec3(.019,.065,.115);
    rgb+=ridge*sky*metal*vec3(.115,.099,.075);
    rgb-=.068*metal*(1.-smoothstep(27.,48.,h));
    if(n.z>.88&&h<122.)rgb*=.80+.19*sky;
    if(h>150.){
     // Return flange beneath the satin crown is dark anodised steel.
     float flange=smoothstep(.12,.45,abs(n.x))*(1.-smoothstep(.85,.99,sky));
     rgb=mix(rgb,vec3(.177,.214,.274)+.12*sky+.07*fres,.82*flange);
     rgb+=.14*abs(n.z)*(1.-flange);
    }
    if(finish==1.&&paint.b>.79&&paint.b<.83&&paint.r<.72)
     rgb*=.86-.31*roll;
   }
   if(poseId==42.){
    rgb+=vec3(.015,.006,-.007)*metal*(1.-sky);
    rgb+=sky*metal*vec3(.061,.036,.006);
   }
   if(poseId==43.){
    float gold=smoothstep(.12,.38,paint.r-paint.b);
    rgb+=gold*sky*sky*vec3(.25,.213,.16);
    rgb*=1.-gold*(1.-sky)*vec3(.08,.15,.22);
   }
   if(poseId==44.){
    rgb+=vec3(.047,.032,.006)*sky*(1.-smoothstep(24.,38.,h));
    rgb+=enamelBlue*smoothstep(85.,106.,h)*vec3(.14,.10,.045);
    if(paint.r>.8&&paint.b<.32)rgb-=vec3(.18,.129,.036)*sky;
    // Work in the hangar frame. The warm light beneath the entry beam
    // falls across the safety paint, ending at the lip of the ramp.
    vec2 bay=wp.xz-vec2(-14.55,-214.);
    float deck=sky*(1.-smoothstep(22.,28.,h))*smoothstep(9.,19.,h);
    vec2 pool=vec2(bay.x+.49*bay.y+26.,bay.y+4.)/vec2(23.,44.);
    float spill=exp(-dot(pool,pool));
    rgb+=deck*(vec3(.33,.216,.104)*spill-.052*(1.-spill));
    float eave=smoothstep(68.,88.,abs(bay.y))*(1.-smoothstep(31.,48.,h));
    rgb*=1.-.44*eave*(1.-sun)*(.5+.5*sky);
    float gutter=smoothstep(76.,98.,h)*(1.-smoothstep(104.,110.,h));
    rgb+=gutter*enamelBlue*vec3(.063,.040,.006);
    rgb+=roll*(1.-enamelBlue)*vec3(.045,.044,.035);
    rgb-=.116*metal*(1.-smoothstep(64.,87.,h))*smoothstep(39.,55.,h);
    if(bay.x> -28.&&bay.x<4.&&h>48.){
     float recess=smoothstep(.33,.48,paint.b-paint.r);
     rgb-=vec3(.135,.166,.196)*recess;
     rgb+=vec3(.022,.061,.118)*recess*smoothstep(12.,32.,abs(bay.y))*(1.-smoothstep(61.,78.,abs(bay.y)));
    }
   }
   if(poseId==65.||poseId==66.){
    rgb+=max(0.,dot(n,normalize(vec3(.87,.03,-.48))))*vec3(.127,.095,.073);
    rgb-=.044*metal*roll;
    rgb+=.075*enamelBlue*(1.-sky);
   }
   if(poseId==46.){
    rgb+=enamelBlue*.066*(1.-sky);
   }
   if(poseId==48.||poseId==50.){
    float collar=smoothstep(78.,84.,h)*(1.-smoothstep(90.,96.,h));
    rgb-=vec3(.052,.073,.093)*metal*collar;
    rgb+=vec3(.054,.044,.023)*(1.-smoothstep(4.,10.,h));
    if(h>129.&&sky>.92&&paint.b<.15)rgb*=.43;
    if(paint.b>paint.r+.14&&h<80.)rgb+=vec3(.009,.027,.039)*(1.-sky);
   }
   // Soft shoulder for zinc plates, preserving luminance differences on the caps.
   float peak=max(rgb.r,max(rgb.g,rgb.b));
   if(peak>.78){
    float range=.22-.049*sun*smoothstep(.35,.8,diffuse);
    rgb*=(.78+range*(1.-exp(-1./range*(peak-.78))))/peak;
   }
  }
  // Optical adjustments to each paint swatch are independent of position.
  // The sky-facing response and ground bounce stay in the world frame.
  float verticalBand=1.-smoothstep(.06,.68,sky);
  float curveBand=smoothstep(.18,.58,sky)*(1.-smoothstep(.86,.99,sky));
  float substrate=sqrt(ambient*.67+.33);
  float broadSpec=pow(max(0.,dot(n,normalize(eye+L))),18.);
  rgb*=vec3(1.)+pigment.rgb;
  rgb+=substrate*(pigment.w+response.x*verticalBand+response.y*curveBand+response.z*sky*sky*sky);
  rgb+=response.w*(1.-ambient);
  rgb+=polish.x*sun*diffuse*albedo+polish.y*sun*broadSpec;
  rgb+=polish.z*fres*vec3(.62,.85,1.)*ambient;
  rgb+=polish.w*vec3(1.,.04,-.87)*substrate;
  if(poseId>=41.&&poseId<=87.&&h>2.){
   float streak=fb(vec2(uv.x*1.14,uv.y*.071));
   vec3 shine=metalFinish(n,eye,L,sun,sky,ambient,grain,streak);
   bool mobile=poseId>=52.&&poseId<=58.;
   bool fixture=poseId>=83.;
   float under=1.-smoothstep(.22,.74,ambient);
   rgb+=shine*(mobile?.69:fixture?.82:.48)*(1.-.40*smoothstep(.72,.99,sky));
   rgb*=1.-under*(mobile?.062:.047);
   if(mobile||fixture){
    rgb+=.07*(rgb-.39);
    rgb+=vec3(-.019,-.008,.032)*smoothstep(.15,.55,paint.b);
   }
   if(industrial){
    rgb+=vec3(-.012,-.008,.007)*sky;
    rgb+=.034*(rgb-.38);
   }
   if(poseId==65.||poseId==66.){
    float hoop=1.-smoothstep(1.2,2.4,abs(mod(h+3.1,14.4)-7.2));
    rgb-=.064*hoop*(1.-sky)*(1.-smoothstep(127.,157.,h));
    rgb+=vec3(-.015,.001,.025)*smoothstep(.23,.58,paint.b);
   }
   if(poseId==48.||poseId==50.){
    float cold=1.-smoothstep(.1,.32,paint.r-paint.b);
    rgb+=vec3(-.002,.007,.029)*cold;
    rgb+=vec3(.061,.049,.05)*smoothstep(.62,.95,sky)*cold;
   }
  }
  if(plant&&h>2.&&p.y>467.){
   // The smooth upper cuticle gives a narrow warm edge. Transmitted
   // illumination lifts the leaf veins that face away from the sun.
   float tall=smoothstep(62.,119.,h);
   float green=paint.g-.5*(paint.r+paint.b);
   float cuticle=pow(max(0.,dot(n,normalize(vec3(.109,.997,-.11)))),6.);
   float backlight=pow(max(0.,-dot(n,L)),2.);
   float exposed=clamp(sun+.17*sky,.0,1.);
   rgb=mix(rgb,vec3(dot(rgb,vec3(.29,.64,.07)))*vec3(1.,.98,.91),.24);
   rgb+=(rgb-.231)*vec3(.16,.14,.12);
   float wax=mix(.56,1.,smoothstep(760.,1680.,p.x));
   rgb+=vec3(.18,.18,.17)*cuticle*tall*exposed*wax;
   rgb+=tall*backlight*vec3(.125,.14,.088)*sun;
   rgb+=vec3(.074,.068,.04)*smoothstep(.044,.12,green)*sky*tall*sun;
   rgb-=vec3(.023,.024,.021)*smoothstep(663.,844.,p.y)*(1.-tall*.65);
   rgb-=vec3(.021,.017,.007)*(1.-tall)*(1.-sun);
  }
  if(poseId==79.){
   float glass=smoothstep(.18,.29,paint.g-paint.r)*smoothstep(.41,.59,paint.g);
   rgb+=glass*vec3(.015,.149,.079)*(1.-.63*sun)*smoothstep(8.,20.,h);
   float arched=smoothstep(.08,.31,paint.b-paint.r);
   if(paint.b-paint.r>.34)rgb+=vec3(.015,.048,.095);
   if(h>29.&&h<82.&&paint.b>.73)rgb+=.033*sun+.046*pow(max(0.,dot(n,normalize(vec3(.94,.44,.03)))),3.)-.025*(1.-sun);
   rgb+=arched*vec3(.022,.048,.095)*(1.-.45*sun);
   float zinc=smoothstep(.63,.85,paint.b);
   rgb+=zinc*(.11*(grit-.51)+.097*(wash-.47));
   rgb+=vec3(.026,.028,.021)*sun*sky;
  }
  if(poseId==44.){
   float glass=smoothstep(.194,.34,paint.b-paint.r);
   rgb+=glass*vec3(.028,.071,.122)*smoothstep(21.,58.,h);
   vec2 local=wp.xz-vec2(-14.55,-214.);
   if(paint.b-paint.r>.449&&h>46.&&local.x> -31.&&local.x<2.){
    float facing=abs(dot(n,eye));
    rgb=mix(rgb,vec3(.087,.227,.436)+vec3(.065,.098,.153)*facing+.066*sun,.65);
   }
   float ramp=smoothstep(3.,11.,local.x)*(1.-smoothstep(21.,27.,h))*sky;
   float edge=smoothstep(29.,37.,abs(local.y));
   float rolling=smoothstep(.28,.91,paint.b);
   float stain=fb(wp.xz*.069+vec2(.1,.47)*grit);
   rgb+=ramp*(vec3(.07,.053,.038)*(1.-edge)*(.67+.59*stain)+edge*(rolling-.49)*.395);
   rgb+=ramp*((stain-.53)*.21+(grit-.5)*.084);
   if(h>116.&&paint.b<.25)rgb*=.59;
   if(h>55.&&paint.b>.57){
    float trail=fb(vec2(wp.x*.76,wp.z*.063));
    rgb+=.118*(grit-.49)+.076*(trail-.53);
   }
  }
  if(poseId==67.||poseId==78.){
   float zinc=smoothstep(.48,.79,paint.b);
   rgb+=zinc*.065*(grain-.5);
   if(poseId==67.)rgb+=sky*(zinc-.31)*vec3(.192,.156,.129);
   if(poseId==67.){
    // Rust collects beside the guide rails. Ore sliding down the chute
    // strips oxide from the centre of the inclined sheet.
    float contact=fb(vec2(wp.x*.067,wp.z*.116)+.85*grit);
    float iron=smoothstep(.365,.694,.71*contact+.29*wash+.39*(grit-.5));
    if(h<27.&&sky>.6&&paint.r>.62&&paint.g<.82&&paint.b>.33&&paint.b<.79){
     rgb+=vec3(.239,.25,.26)*(iron-.54)+.142*(grain-.5);
    }
    if(h>30.&&paint.r-paint.b>.21){
     // Small polished facets carry a warm highlight on the upper layer.
     float facetLight=pow(max(0.,dot(n,normalize(vec3(-.14,.962,.231)))),6.);
     float surface=smoothstep(30.,39.,h);
     rgb+=vec3(.17,.126,.086)*(grain-.49);
     rgb+=vec3(.324,.241,.135)*(surface*facetLight*(.42+.58*sun)-.043);
     rgb+=vec3(.034,-.012,-.037)*surface;
    }
   }
   if(poseId==78.&&h>32.&&h<96.){
    float pipe=1.-smoothstep(.048,.151,abs(paint.r-paint.b));
    float fold=pow(max(0.,dot(n,normalize(vec3(-.368,.875,.29)))),12.);
    rgb+=pipe*vec3(.103,.109,.117)*fold*sun;
   }
  }
  if(poseId>=83.&&poseId<=87.){
   float enamel=smoothstep(.122,.24,paint.b-paint.r);
   rgb+=vec3(.026,.041,.092)*enamel*sky;
   rgb+=vec3(.14,.155,.187)*pow(max(0.,dot(n,normalize(vec3(.26,.86,.27)))),8.)*ambient;
   if(h<12.)rgb*=vec3(.734,.756,.858);
   if(h>12.&&h<27.&&paint.b>.65)
    rgb+=vec3(.3,.296,.277)*sky+.078*(1.-sky);
   if(h>20.&&paint.r<.37)rgb*=.78;
   if(h>21.&&h<48.&&paint.r<.61)rgb*=.774;
   if(h>44.&&paint.b>.57)rgb+=vec3(.048,.061,.084)*sky;
   if(h>50.&&paint.r>.48&&paint.r<.65)rgb*=.78;
   if(h>30.&&paint.b>.68)rgb+=vec3(.162,.168,.229)*(.42+.58*sky);
   if(h>34.&&poseId==85.)rgb+=vec3(.043,.051,.098)*smoothstep(.15,.43,paint.b);
  }
  if(poseId==96.){
   float transmission=.395+.123*abs(dot(n,L))+.095*sun;
   rgb=paint*transmission+.014;
  }
  // Two low-order directional terms for skylight and a rough coat.
  // Shared pigment coefficients are defined per material, never per
  // vertex or image location. All light directions are in world space.
  if(poseId>=40.&&poseId<=87.){
   float sideBounce=dot(n,normalize(vec3(.84,.24,-.56)));
   float skyScatter=max(0.,dot(n,normalize(vec3(-.25,.84,.48))));
   float groundBounce=(1.-smoothstep(6.,49.,h))*(1.-.39*sky);
   float darkEdge=1.-smoothstep(.16,.76,ambient);
   rgb+=scatterGain.x*vec3(.785,.895,1.)*sideBounce*ambient;
   rgb+=scatterGain.y*vec3(.955,.969,1.)*skyScatter*ambient;
   rgb+=scatterGain.z*vec3(1.,.876,.692)*groundBounce;
   rgb+=scatterGain.w*vec3(.96,.96,1.)*darkEdge;
   vec3 reflected=reflect(-eye,n);
   float horizon=1.-smoothstep(.01,.46,abs(reflected.y-.14));
   float bareMetal=smoothstep(.329,.73,paint.b);
   float velvet=1.-smoothstep(.12,.77,abs(dot(n,eye)));
   rgb+=reflectionGain.x*vec3(.79,.894,1.)*horizon*ambient;
   rgb+=reflectionGain.y*vec3(1.,.947,.83)*pow(broadSpec,3.)*sun;
   rgb+=reflectionGain.z*vec3(.72,.84,1.)*velvet*substrate;
   rgb+=reflectionGain.w*vec3(1.,.18,-.77)*sky*bareMetal;
   // Dust collects near the foundation, exposed upper surfaces chalk,
   // and salt-bearing air comes from the ocean side of the island.
   float rise=clamp(localStation.y,0.,1.);
   float salt=dot(n,normalize(vec3(.71,.15,-.69)));
   float lip=smoothstep(.70,.971,rise);
   float apron=1.-smoothstep(.07,.38,rise);
   rgb+=ageing.x*vec3(.95,.975,1.)*lip*substrate;
   rgb+=ageing.y*vec3(1.,.894,.72)*apron*substrate;
   rgb+=ageing.z*vec3(.84,.9,1.)*salt*sky;
   rgb+=ageing.w*vec3(.89,.94,1.)*smoothstep(.18,.64,rise)*(1.-lip)*ambient;
   rgb+=interreflection.x*vec3(.75,.86,1.)*clearance*sky;
   rgb+=interreflection.y*bounced*(.52+.48*ambient);
   rgb+=interreflection.z*(1.-sun)*substrate;
   rgb+=interreflection.w*sun*vec3(1.,.22,-.72)*(1.-fres);
   // Reflections along and across the rolling axis of the sheet.
   // Directional roughness varies with the extrusion, never the camera.
   vec3 tangent=poseId==41.||poseId==79.?vec3(0.,0.,1.):vec3(1.,0.,0.);
   float crossSlope=dot(n,cross(tangent,vec3(0.,1.,0.)));
   float band=1.-smoothstep(.06,.68,abs(dot(reflected,tangent)));
   rgb+=anisotropy.x*vec3(.85,.92,1.)*band*ambient;
   rgb+=anisotropy.y*vec3(.90,.95,1.)*crossSlope*ambient;
   rgb+=anisotropy.z*(sky-abs(dot(n,tangent)))*substrate;
   rgb+=anisotropy.w*vec3(.98,.96,.89)*diffuse*sun*sun;
   // Salt and oxidation warm the substrate. A matte finish returns
   // more diffuse afternoon light and less cold, directional sky fill.
   float face=clamp(dot(n,eye),0.,1.);
   float diffuseRatio=sun*(.19+.81*diffuse)-.32*ambient;
   float coatingWeight=.53+.47*bareMetal;
   float zenith=smoothstep(-.21,.87,reflected.y);
   rgb+=temper.x*vec3(.046,.009,-.038)*substrate*coatingWeight;
   rgb+=temper.y*vec3(.126,.116,.098)*diffuseRatio;
   rgb+=temper.z*vec3(.083,.090,.108)*ambient*(pow(1.-face,1.5)+.78*broadSpec*sun);
   rgb+=temper.w*vec3(.088,.103,.119)*ambient*(zenith-.39+.31*band)*coatingWeight;
  }else if(plant){
   // Models of the same species share the transmission, bloom and wax
   // responses from ground-level shoots to the exposed crown.
   float stem=smoothstep(.5,14.,h);
   float leaf=smoothstep(18.,52.,h);
   float crown=smoothstep(55.,122.,h);
   float shelter=1.-sun;
   float gap=1.-ambient;
   float low=1.-leaf;
   float translucency=smoothstep(.26,.82,-dot(n,L));
   vec3 warm=vec3(1.,.94,.69),cool=vec3(.76,.86,1.);
   rgb+=.74*warm*stem*(ageing.x*crown+ageing.y*(leaf-crown)+ageing.z*low);
   rgb+=.79*ageing.w*cool*gap*low;
   rgb+=.53*warm*(scatterGain.x*sun*leaf+scatterGain.y*shelter*leaf);
   rgb+=.64*cool*(scatterGain.z*sun*low+scatterGain.w*shelter*low);
   rgb+=.52*reflectionGain.x*translucency*sun*warm;
   rgb+=.46*reflectionGain.y*broadSpec*sun*sky;
   rgb+=.56*reflectionGain.z*sky*ambient*cool;
   rgb+=.63*reflectionGain.w*vec3(.92,.094,-.94)*low;
   rgb+=.59*anisotropy.x*gap*leaf+.65*anisotropy.y*sun*stem*ambient;
   rgb+=.65*anisotropy.z*(1.-stem)*sky+.41*anisotropy.w*ambient*leaf;
  }else if(poseId>=90.&&poseId<=95.){
   float chalk=fb(uv*.078);
   float salt=fb(uv*.025+1.4*chalk);
   rgb+=.8*scatterGain.x*(salt-.51)+scatterGain.y*(chalk-.5);
   rgb+=.82*scatterGain.z*(1.-nearShade)+.7*scatterGain.w*(1.-sun);
   rgb+=.67*ageing.x*sun*diffuse+.64*ageing.y*(1.-sky);
   rgb+=.58*ageing.z*sky*(1.-ambient)+.78*ageing.w*sun*(wash-.47);
   rgb+=.67*anisotropy.x*(1.-ambient)*(1.-sun);
   rgb+=.52*anisotropy.y*sun*ambient+.41*anisotropy.z*(grain-.5);
   rgb+=.63*anisotropy.w*(grit-.52);
  }
  if(poseId==41.&&finish==1.&&paint.r>.98&&h>71.){
   // Folded zinc laps on the barrel roof. Sample along the radius of
   // the original cylinder, before any assembly dimensions are applied.
   float tangent=abs(localStation.x-.5)*164.;
   float rise=localStation.y*155.-75.;
   float arc=atan(max(.01,rise),max(.01,tangent))*69.;
   float run=min(abs(arc-30.1),abs(arc-50.58));
   float runoff=fb(vec2(wp.z*.65,arc*.068));
   float zinc=smoothstep(18.,34.,tangent);
   float fold=1.-smoothstep(.26,1.08,run);
   float stain=1.-smoothstep(.64,3.8,run);
   rgb-=zinc*(.087*fold+.018*stain*(.16+runoff))*(.71+.45*grit);
   rgb+=zinc*(.023*(runoff-.5)+.013*(grain-.5)+.006);
   // The front and rear barrels are separate rolls. Recess each
   // standing seam and pick up the sky on the return edge.
   float rail=localStation.z*193.714;
   float span=rail<92.?rail-45.5:rail-135.75;
   float lap=mod(span+12.375,24.75)-12.375;
   float rivet=length(vec2(abs(lap)-1.5,mod(arc+3.45,6.9)-3.45));
   float washout=.65+.35*sun;
   float crimp=(1.-smoothstep(.19,.97,abs(lap)))*.082;
   float flange=(1.-smoothstep(.1,1.22,abs(lap+1.23)))*.043*sky;
   float fleck=(1.-smoothstep(.09,.85,rivet))*.094;
   float salt=rail>92.?.017:-.013;
   float grille=(1.-smoothstep(5.,11.,abs(span)))*(1.-smoothstep(12.,28.,abs(arc-39.)));
   rgb+=zinc*(salt*washout+flange-(crimp+fleck)*(.38+.45*grain)-(rail<92.?.077:0.)*grille);
  }
  if(poseId==41.&&paint.r<.56&&localStation.y>.56){
   vec3 part=localStation*vec3(166.118,156.009,193.714);
   float arc=atan(part.y-75.,abs(part.x-83.06))*69.;
   // Reflective leading edges of the sheet louvers above the air intake.
   if(abs(part.z-44.)<9.3&&abs(arc-40.6)<12.){
    float blade=cos(6.283185*(arc-31.8)/3.08);
    rgb+=vec3(.118,.123,.131)*(blade-.05)*(.38+.36*ambient);
   }
  }
  if(poseId==41.&&paint.b>.33&&paint.r<.23&&h>139.){
   rgb*=vec3(.69,.73,.79);
  }
  if(poseId==44.&&h>44.&&paint.b-paint.r>.47){
   // Light scatters inside the curved blue glass at the hangar entrance.
   rgb+=vec3(.032,.095,.15)*(1.-smoothstep(.20,.45,rgb.b));
  }
  if(paint.r>.98&&paint.g>.45&&paint.b<.4&&finish!=1.)rgb=(finish==5.?vec3(1.,.623,.382):vec3(1.,.71,.32))+.14*sin(time*4.+uv.y*.21);
  if(poseId>=40.&&poseId<=87.){
   vec4 haze=climate[24],glaze=climate[25],sheen=climate[26],proximity=climate[27];
   rgb+=haze.rgb*.042*(1.-sun)+glaze.rgb*.054*sun;
   rgb+=sheen.x*.093*sky*(1.-sky)*4.+sheen.y*.082*sky*sky+sheen.z*.096*sun*broadSpec;
   rgb+=sheen.w*.046*fres*vec3(.84,.9,1.);
   rgb+=(rgb-.41)*.17*glaze.w;
   rgb+=haze.w*.058*(1.-ambient);
   rgb+=proximity.rgb*.042*(1.-smoothstep(3.,43.,h))+proximity.w*.074*(1.-nearShade);
  }
  float mist=clamp(.027+.024*climate[28].w+(430.-p.y)*(.000114+.000085*climate[29].w),.005,.13);
  rgb=mix(rgb,vec3(1.,.86,.68)+climate[30].rgb*.18,mist);
  rgb=mix(vec3(dot(rgb,vec3(.24,.62,.14))),rgb,.89+.1*climate[30].w);
  if(industrial||poseId>=52.&&poseId<=58.||poseId>=83.&&poseId<=87.){
   float high=smoothstep(.43,.88,max(rgb.r,max(rgb.g,rgb.b)));
   rgb+=high*(1.-rgb)*.062;
   rgb+=vec3(.042,.041,.039)*sky*sun*smoothstep(.47,.89,paint.b);
  }
  rgb+=vec3(.018,.012,.008);
  if(industrial||poseId>=52.&&poseId<=58.){
   // The dielectric clear coat reflects part of the incoming flux.
   // Reduce diffuse return in the hot lobe before tone mapping. Preserve
   // the small variation of rough zinc in the brightest part of a roll.
   float incoming=smoothstep(.42,.88,diffuse)*sun;
   float facing=smoothstep(.49,.95,dot(n,eye));
   float hot=incoming*facing*smoothstep(.56,.82,paint.b);
   float rough=fb(wp.xz*.205+vec2(.31,.18)*wp.y);
   rgb-=hot*vec3(.143,.118,.089)*smoothstep(.59,.87,rgb);
   rgb+=hot*(.137*(rough-.5)+.058*(grain-.5));
   float peak=max(rgb.r,max(rgb.g,rgb.b));
   float start=.842-.107*hot;
   float span=.997-start;
   if(peak>start)rgb*=(start+span*(1.-exp(-(peak-start)/span)))/peak;
  }
  if(industrial&&h>5.){
   // Reflections of the sky on a small rounded return. Shiny steel draws
   // a narrower stripe than the slightly chalky blue enamel.
   float enamel=smoothstep(.046,.22,paint.b-paint.r);
   float metal=smoothstep(.28,.65,paint.b);
   float oxidized=fb(wp.xz*.19+.22*h);
   vec3 refl=reflect(-eye,n);
   float rib=pow(1.-min(1.,abs(refl.y-.22)),14.+19.*metal);
   float lip=pow(1.-clamp(dot(n,eye),0.,1.),3.);
   float cloud=pow(max(0.,dot(refl,normalize(vec3(.12,.81,-.57)))),8.);
   float paintSheen=(.39+.61*enamel)*(.42+.58*metal);
   float exposed=smoothstep(.13,.74,ambient)*(.32+.68*oxidized);
   vec3 reflected=vec3(.69,.85,1.)*(.172*rib+.198*lip+.131*cloud);
   rgb+=.44*paintSheen*reflected*exposed*(1.-.7*sun);
   
   if(poseId==78.&&h>36.&&h<93.&&paint.b>.47&&paint.b<.64){
    float rim=pow(max(0.,dot(n,normalize(vec3(.14,.91,.39)))),10.);
    rgb+=vec3(.115,.12,.124)*rim*(1.-enamel)*(.59+.41*sun);
   }
  }
  if(poseId==44.&&finish==1.&&paint.b>.998&&paint.r>.84&&paint.g>.927){
   // The zinc skin follows an elliptical roll. Fold positions are measured
   // along the unclamped cross section, before changing the bay spacing.
   float rise=117.463*localStation.y-47.23;
   float transverse=abs(214.006*localStation.z-112.38);
   float angle=degrees(atan(max(.001,rise),max(.001,.73*transverse)));
   float recess=min(abs(angle-14.2),abs(angle-26.1));
   float crease=min(abs(angle-38.4),abs(angle-61.9));
   float metal=1.-smoothstep(59.,64.,angle);
   float edgeLight=exp(-pow(abs((angle-16.5)/1.48),2.));
   float height=reflect(-eye,n).y;
   float glint=exp(-pow(abs((height-.458)/.128),2.));
   float soft=exp(-pow(abs((height-.834)/.072),2.));
   float dust=fb(vec2(wp.x*.41,wp.z*.11));
   vec3 tint=mix(vec3(.96,.97,1.),vec3(.86,.95,1.),metal);
   rgb+=tint*(.088*glint+.057*soft+.085*edgeLight)*(.83+.34*dust)*metal;
   rgb-=(.052*(1.-smoothstep(.2,1.35,recess))+.071*(1.-smoothstep(1.,6.1,crease)))*(.74+.52*dust);
   rgb-=vec3(.086,.076,.031)*(1.-metal);
   float run=335.867*localStation.x;
   float rim=mod(run-56.,28.65);
   float edge=1.-smoothstep(.4,4.,min(rim,28.65-rim));
   float bead=1.-smoothstep(.21,1.08,abs(angle-30.));
   float lap=1.-smoothstep(.14,1.1,abs(angle-32.));
   float flux=(.46+.54*ambient)*(.46+.54*sky);
   rgb+=tint*((bead*.091-lap*.058)*flux-.036*edge*(.66+.68*dust))*metal;
  }
  if(poseId==44.){
   vec3 bay=localStation*vec3(335.867,117.463,214.006)-vec3(251.77,0.,112.38);
   if(bay.y>22.4&&bay.y<24.5&&sky>.44&&
       (distance(paint,vec3(.208,.192,.169))<.005||distance(paint,vec3(.969,.714,.243))<.005)){
    // Both the inset bars and the deck have one continuous striped finish.
    // Wear from rolling contact breaks up the orange paint at its edges.
    float v=bay.x/.984+20.4;
    float along=-bay.z/.984-.41*v;
    float band=cos((along-5.13)*6.2831853/10.7);
    float fade=(1.-smoothstep(15.,22.,abs(v)))*(.64+.65*grit);
    float returnLight=1.-smoothstep(8.,34.,abs(bay.z+10.));
    rgb+=fade*(vec3(.101,.069,.049)*band*(.24+.76*returnLight)-vec3(.019,.017,.007));
    rgb+=vec3(.104,.128,.165)*smoothstep(6.,36.,bay.z);
    rgb+=vec3(.052,.008,-.035)*returnLight;
   }
   if(bay.y>46.&&bay.x> -21.&&bay.x<6.){
    // Glazing beneath the deep overhang takes cool light at the front
    // and falls into shade as it returns beneath the projecting lip.
    float centre=1.-smoothstep(2.,13.,abs(bay.x+1.5));
    float arch=atan(max(.001,bay.y-47.),max(.001,abs(bay.z)*.69));
    float pane=.5-.5*cos(arch*32.);
    float glow=centre*(.42+.58*pane)*smoothstep(44.,76.,bay.y);
    if(distance(paint,vec3(.145,.369,.675))<.006){
     rgb+=vec3(.004,-.088,-.217)+vec3(.011,.185,.416)*glow;
    }else if(distance(paint,vec3(.133,.145,.165))<.006){
     rgb+=vec3(.003,.099,.211)*glow;
    }
   }
  }
  if(poseId==48.||poseId==50.){
   // Diffuse sky fill on the outside of the painted turbine housings.
   float shell=smoothstep(12.,28.,h)*(1.-smoothstep(74.,87.,h));
   float cobalt=smoothstep(.08,.205,paint.b-paint.r);
   vec3 skyFill=mix(vec3(.051,.049,.048),vec3(.095,.106,.133),cobalt);
   // The circumsolar sky remains visible when a narrow mast cuts
   // across the direct beam. Preserve the edge of its cast shadow.
   float circumsolar=smoothstep(.08,.74,diffuse)*(1.-sun);
   skyFill+=vec3(.052,.109,.132)*cobalt*circumsolar;
   vec3 gap=skyFill*(.66+.34*ambient)-rgb;
   rgb+=shell*.5*(gap+sqrt(gap*gap+.000064));
  }
  if((poseId>=40.&&poseId<=87.)||pavingFinish){
   // Weathering on a slab follows exposure to open sky and direct light.
   float exposure=pavingFinish?.5*(sun+ambient):localStation.y;
   rgb+=sideLight(wp,n,int(paintID),exposure,ambient,sun);
   vec4 angles=lobeAngles(n,eye,L),flux=lobeStrength(n,sun,ambient);
   rgb+=lobeResponse(angles,flux,int(paintID));
   if(!pavingFinish&&batchID>.5)rgb+=machining(angles,flux,int(batchID),n);
   if(sheetID>.5)rgb+=panelFinish(n,eye,L,ambient,sun,int(sheetID));
  }
  for(int i=0;i<2;i++){
    vec2 g=i==0?vec2(503.,744.):vec2(790.,919.);
    vec2 foot=g-vec2(1024.,576.);
    vec3 core=vec3(foot.x+2.*foot.y,0.,2.*foot.y-foot.x)*.70710678;
    core.y=86.;
    vec3 lightDir=core-wp;
    float dist=length(lightDir);
    float wrapped=clamp(.42+.75*dot(n,lightDir/max(dist,.01)),0.,1.);
    float light=(.93+.055*sin(time*4.)+.015*sin(time*9.5));
    rgb+=vec3(.82,.354,.112)*exp(-dist*.051)*(.68+.7*wrapped)*light;
    if((poseId==48.||poseId==50.)&&dist<30.&&h>76.){
     float flare=smoothstep(11.,17.,dist)*(1.-smoothstep(24.,30.,dist));
     rgb+=vec3(.212,.107,.041)*flare*(.64+.35*wrapped)*light;
    }
    if((poseId==48.||poseId==50.)&&dist<15.&&h>77.)
     rgb+=vec3(.24,.23,.22)*exp(-dist*.065)*light;
  }
  if((poseId<40.||poseId>87.)&&localStation.y>.5)
   rgb+=slabFinish(int(floor(localStation.y+.5))-1,localStation.xz,sun,ambient,grit,grain);
  if(plant&&h>58.){
   // Keep the green of a waxed frond visible under a direct glint.
   float peak=max(rgb.r,max(rgb.g,rgb.b));
   if(peak>.54){
    float exposed=smoothstep(58.,96.,h);
    float shoulder=.54+.395*(1.-exp(-max(0.,peak-.54)/.395));
    rgb*=mix(1.,shoulder/peak,exposed);
   }
  }
  if(plant&&h>14.){
   float peak=max(rgb.r,max(rgb.g,rgb.b));
   if(peak>.66)rgb*=(.66+.23*(1.-exp(-(peak-.66)/.23)))/peak;
  }
#ifdef GROUND_BAKE
  gl_FragColor=vec4(rgb,(terrainSurface?.125:.625)+.375*sun);
#else
  gl_FragColor=vec4(rgb,1.);
#endif
 }`,
})
const liveLighting = new T.ShaderMaterial({
  side: lighting.side,
  uniforms: lighting.uniforms,
  defines: { LIVE_RENDERING: 1, RAPID_MATERIAL: 1 },
  vertexShader: lighting.vertexShader,
  fragmentShader: lighting.fragmentShader,
})
const structureLighting = new T.ShaderMaterial({
  side: lighting.side,
  uniforms: lighting.uniforms,
  defines: { LIVE_RENDERING: 1, STRUCTURES_ONLY: 1 },
  vertexShader: lighting.vertexShader,
  fragmentShader: lighting.fragmentShader,
})
// Large assemblies keep their calibrated shading. An assembly ID that is
// constant for the entire draw lets the GPU discard the other buildings'
// material and lighting branches.
const fixedStructureLighting = new Map(
  [41, 44, 48, 50, 65, 66, 78, 79].map(id => [
    id,
    new T.ShaderMaterial({
      side: lighting.side,
      uniforms: lighting.uniforms,
      defines: { LIVE_RENDERING: 1, STRUCTURES_ONLY: 1, FIXED_STRUCTURE_POSE: id + '.0' },
      vertexShader: lighting.vertexShader,
      fragmentShader: lighting.fragmentShader,
    }),
  ]),
)
const terrainLighting = new T.ShaderMaterial({
  side: lighting.side,
  uniforms: lighting.uniforms,
  defines: { LIVE_RENDERING: 1, TERRAIN_ONLY: 1 },
  vertexShader: lighting.vertexShader,
  fragmentShader: lighting.fragmentShader,
})
const vegetationLighting = new T.ShaderMaterial({
  side: lighting.side,
  uniforms: lighting.uniforms,
  defines: { LIVE_RENDERING: 1, VEGETATION_ONLY: 1 },
  vertexShader: lighting.vertexShader,
  fragmentShader: lighting.fragmentShader,
})
const terrainBakeLighting = new T.ShaderMaterial({
  side: lighting.side,
  uniforms: lighting.uniforms,
  defines: { LIVE_RENDERING: 1, GROUND_BAKE: 1 },
  vertexShader: lighting.vertexShader,
  fragmentShader: lighting.fragmentShader,
})
const coastBaker = new T.Scene()
const coastBakeMesh = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    defines: { LIVE_RENDERING: 1, COAST_BAKE: 1 },
    uniforms: { spectrum, noiseMap: { value: noiseMap } },
    vertexShader: `
 varying vec2 coord;
 void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
 `,
    fragmentShader: `
 varying vec2 coord;
 uniform vec4 spectrum[12];
 const float time=0.;
 const vec3 wp=vec3(0.);
 ${noiseGlsl}${oceanFieldGlsl}
 void main(){
  float height=coastStatic((coord-.5)*6000.);
  float encoded=clamp(floor(32768.+height*16.+.5),0.,65535.);
  vec2 slope=.5+(.2*2048./6000.)*vec2(dFdx(height),dFdy(height));
  gl_FragColor=vec4(vec2(floor(encoded/256.),mod(encoded,256.))/255.,slope);
 }
 `,
  }),
)
coastBakeMesh.frustumCulled = false
coastBaker.add(coastBakeMesh)
const batchMaterials = world.children.map(batch => ({
  batch,
  original: batch.material,
  live: batch.userData.terrain
    ? terrainLighting
    : batch.userData.vegetation
      ? vegetationLighting
      : batch.userData.structures
        ? (fixedStructureLighting.get(batch.userData.structurePose) ?? structureLighting)
        : liveLighting,
}))
let usingLiveMaterials = false
export function setLiveMaterials(enabled) {
  if (enabled === usingLiveMaterials) return
  usingLiveMaterials = enabled
  for (const { batch, original, live } of batchMaterials) batch.material = enabled ? live : original
}
const mobileShadowLighting = new T.ShaderMaterial({
  side: lighting.side,
  uniforms: lighting.uniforms,
  defines: { MOBILE_SHADOW: 1 },
  vertexShader: lighting.vertexShader,
  fragmentShader: `
 varying vec3 wp;
 flat varying float poseId;
 void main(){
  float height=clamp(wp.y+12.,0.,255.);
  gl_FragColor=vec4(floor(height)/255.,fract(height),poseId/255.,1.);
 }`,
})
const fittedShadowLighting = new T.ShaderMaterial({
  side: lighting.side,
  uniforms: lighting.uniforms,
  defines: { MOBILE_SHADOW: 1, FITTED_UNIT_SHADOW: 1 },
  vertexShader: mobileShadowLighting.vertexShader,
  fragmentShader: mobileShadowLighting.fragmentShader,
})
// A hull's fit is constant under the gameplay rig. Apply the same section
// and assembly fit once, then update only the unit pose in the live pass.
function fitShadowHull(point, id) {
  const station = id * 76
  let x = (point.x - stationData[station]) / stationData[station + 4]
  let y = (point.y - stationData[station + 1]) / stationData[station + 5]
  let z = (point.z - stationData[station + 2]) / stationData[station + 6]
  if (stationData[station + 3] > 0.5) {
    const offset = (u, axis) => {
      const i = Math.max(0, Math.min(15, Math.floor(u)))
      const k = station + 8 + 4 * i + axis
      return T.MathUtils.lerp(stationData[k], stationData[k + 4], T.MathUtils.clamp(u - i, 0, 1))
    }
    point.x += offset(x, 0)
    point.y += offset(y, 1)
    point.z += offset(z, 2)
    const start = id * bayWidth * 4
    if (bayData[start + 3] > 0.5) {
      const unit = (bayCount - 1) / 16
      x = T.MathUtils.clamp(x * unit, 0, bayCount - 1)
      y = T.MathUtils.clamp(y * unit, 0, bayCount - 1)
      z = T.MathUtils.clamp(z * unit, 0, bayCount - 1)
      const i = Math.min(Math.floor(x), bayCount - 2),
        j = Math.min(Math.floor(y), bayCount - 2),
        k = Math.min(Math.floor(z), bayCount - 2)
      const fx = x - i,
        fy = y - j,
        fz = z - k
      const base = start + 4 * (i + bayCount * (j + k * bayCount))
      for (let dz = 0; dz < 2; dz++)
        for (let dy = 0; dy < 2; dy++)
          for (let dx = 0; dx < 2; dx++) {
            const n = base + 4 * (dx + dy * bayCount + dz * bayCount * bayCount)
            const weight = (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy) * (dz ? fz : 1 - fz)
            point.x += weight * bayData[n]
            point.y += weight * bayData[n + 1]
            point.z += weight * bayData[n + 2]
          }
    }
  }
  const start = id * 16,
    height = profileData[start + 2]
  if (height < 1) return
  const t = point.y / height,
    arc = T.MathUtils.clamp(t, 0, 1)
  const a = T.MathUtils.clamp((t - 0.29) / 0.66, 0, 1),
    top = a * a * (3 - 2 * a)
  const px = profileData[start],
    pz = profileData[start + 1],
    angle = profileData[start + 7]
  const cos = Math.cos(angle),
    sin = Math.sin(angle)
  x = (point.x - px) * (1 + profileData[start + 8] + profileData[start + 10] * top) + profileData[start + 13] * top
  z = (point.z - pz) * (1 + profileData[start + 9] + profileData[start + 11] * top) + profileData[start + 14] * top
  point.x = cos * x + sin * z + px + profileData[start + 4]
  point.z = cos * z - sin * x + pz + profileData[start + 5]
  point.y =
    point.y * (1 + profileData[start + 6]) +
    4 * profileData[start + 12] * arc * (1 - arc) +
    profileData[start + 15] * top
}
// Merge the per-part draws into one caster. The vertex shader still applies
// the same hull transforms and infantry gait used in the camera pass.
export function makeUnitCasters() {
  const casters = new T.Scene()
  const transform = new T.Matrix4(),
    color = new T.Color(),
    point = new T.Vector3()
  let vertexCount = 0,
    indexCount = 0
  for (const batch of world.children) {
    const count = batch.userData.mobile.length,
      geometry = batch.geometry
    vertexCount += geometry.attributes.position.count * count
    indexCount += (geometry.index?.count ?? geometry.attributes.position.count) * count
  }
  const positions = new Float32Array(vertexCount * 3),
    poses = new Uint8Array(vertexCount)
  const fittedPositions = new Float32Array(positions.length)
  const triangles = new Uint32Array(indexCount)
  const bounds = new Map()
  let offset = 0,
    element = 0
  for (const batch of world.children) {
    const geometry = batch.geometry,
      position = geometry.attributes.position,
      index = geometry.index
    for (const source of batch.userData.mobile) {
      batch.getMatrixAt(source, transform)
      batch.getColorAt(source, color)
      const pose = Math.floor(color.g / 2)
      poses.fill(pose, offset, offset + position.count)
      if (!bounds.has(pose)) bounds.set(pose, new T.Box3())
      const box = bounds.get(pose)
      for (let i = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i).applyMatrix4(transform)
        box.expandByPoint(point)
        point.toArray(positions, (offset + i) * 3)
        if (pose >= 52) fitShadowHull(point, pose)
        point.toArray(fittedPositions, (offset + i) * 3)
      }
      const length = index?.count ?? position.count
      for (let i = 0; i < length; i++) triangles[element++] = offset + (index ? index.getX(i) : i)
      offset += position.count
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3))
  geometry.setAttribute('shadowPose', new T.BufferAttribute(poses, 1))
  geometry.setIndex(new T.BufferAttribute(triangles, 1))
  const fitted = weldUnitCasters(fittedPositions, poses, triangles)
  const caster = new T.Mesh(geometry, mobileShadowLighting)
  caster.frustumCulled = false
  casters.add(caster)
  casters.userData.original = geometry
  casters.userData.fitted = fitted
  // Include the fitted hull dimensions and the full swing of infantry
  // animation in the conservative broad phase for shadow texture lookups.
  casters.userData.bounds = Array.from(bounds, ([pose, box]) => ({
    index: pose >= 52 ? pose - 52 : pose - 32 + 7,
    box: box.expandByScalar(pose >= 52 ? 48 : 14),
  }))
  return casters
}
// Surface materials and normals split vertices in the visible model. The
// depth pass can share those vertices when position and unit pose agree.
function weldUnitCasters(positions, poses, triangles) {
  const remap = new Uint32Array(poses.length),
    welded = new Map()
  let count = 0
  for (let i = 0; i < poses.length; i++) {
    const j = i * 3,
      x = positions[j],
      y = positions[j + 1],
      z = positions[j + 2],
      pose = poses[i]
    const key = pose + ',' + x + ',' + y + ',' + z
    let vertex = welded.get(key)
    if (vertex === undefined) {
      vertex = count++
      welded.set(key, vertex)
    }
    remap[i] = vertex
  }
  const points = new Float32Array(count * 3),
    ids = new Uint8Array(count)
  for (let i = 0; i < poses.length; i++) {
    const from = i * 3,
      to = remap[i] * 3
    ids[remap[i]] = poses[i]
    points[to] = positions[from]
    points[to + 1] = positions[from + 1]
    points[to + 2] = positions[from + 2]
  }
  const indices = count <= 65536 ? new Uint16Array(triangles.length) : new Uint32Array(triangles.length)
  for (let i = 0; i < triangles.length; i++) indices[i] = remap[triangles[i]]
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.BufferAttribute(points, 3))
  mesh.setAttribute('shadowPose', new T.BufferAttribute(ids, 1))
  mesh.setIndex(new T.BufferAttribute(indices, 1))
  return mesh
}
const projectedBox = new T.Box3()
const solarProjection = new T.Matrix4()
function updateShadowTiles(casters) {
  shadowTileData.fill(0)
  const light = sunlight.value
  const projectTile = x => Math.floor((x / 3100 + 0.5) * shadowTileCount)
  let xMin = shadowTileCount,
    yMin = shadowTileCount,
    xMax = 0,
    yMax = 0
  for (const { index, box } of casters.userData.bounds) {
    const m = unitMotion.value[index].elements
    solarProjection.set(
      m[0] + light.x * m[1],
      m[4] + light.x * m[5],
      m[8] + light.x * m[9],
      m[12] + light.x * m[13],
      0,
      1,
      0,
      0,
      m[2] + light.y * m[1],
      m[6] + light.y * m[5],
      m[10] + light.y * m[9],
      m[14] + light.y * m[13],
      0,
      0,
      0,
      1,
    )
    projectedBox.copy(box).applyMatrix4(solarProjection).expandByScalar(6)
    const left = Math.max(0, projectTile(projectedBox.min.x))
    const right = Math.min(shadowTileCount - 1, projectTile(projectedBox.max.x))
    const top = Math.max(0, projectTile(projectedBox.min.z))
    const bottom = Math.min(shadowTileCount - 1, projectTile(projectedBox.max.z))
    if (right < left || bottom < top) continue
    xMin = Math.min(xMin, left)
    xMax = Math.max(xMax, right + 1)
    yMin = Math.min(yMin, top)
    yMax = Math.max(yMax, bottom + 1)
    for (let row = top; row <= bottom; row++)
      shadowTileData.fill(255, row * shadowTileCount + left, row * shadowTileCount + right + 1)
  }
  shadowTiles.needsUpdate = true
  const tileSize = movingLamp.width / shadowTileCount
  // Only these tiles are sampled in realtime. Clear and redraw their
  // union so a moving unit cannot leave depth behind in a visible tile.
  movingLamp.scissor.set(
    xMin * tileSize,
    yMin * tileSize,
    Math.max(0, xMax - xMin) * tileSize,
    Math.max(0, yMax - yMin) * tileSize,
  )
}
export function bakeUnitShadows(renderer, camera, casters, realtime = false) {
  updateShadowTiles(casters)
  movingLamp.scissorTest = realtime
  const caster = casters.children[0]
  caster.geometry = realtime ? casters.userData.fitted : casters.userData.original
  caster.material = realtime ? fittedShadowLighting : mobileShadowLighting
  pass.value = 1
  renderer.setClearColor(0x000000)
  const shadowMap = lighting.uniforms.unitShadows
  shadowMap.value = emptyDepth
  renderer.setRenderTarget(movingLamp)
  renderer.render(casters, camera)
  renderer.setRenderTarget(null)
  shadowMap.value = movingLamp.texture
  pass.value = 0
  lighting.uniforms.drawUnitShadows.value = true
}
export function bake(renderer, camera, sunOnly = false) {
  terrainLightReady.value = false
  setLiveMaterials(false)
  lighting.uniforms.shadows.value = emptyDepth
  lighting.uniforms.heights.value = emptyDepth
  scene.overrideMaterial = lighting
  excludeMoving.value = true
  renderer.setClearColor(0x000000)
  for (const [i, target] of [
    [1, lamp],
    [2, canopy],
  ]) {
    if (i === 2 && sunOnly) break
    pass.value = i
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
  }
  renderer.setRenderTarget(null)
  pass.value = 0
  excludeMoving.value = false
  lighting.uniforms.shadows.value = lamp.texture
  lighting.uniforms.heights.value = canopy.texture
}
// Cache the static diffuse response of the actual terrain surfaces in world
// coordinates. The camera, ripples, and unit shadows still render each frame.
function bakeTerrainLight(renderer, camera) {
  const scissor = renderer.getScissorTest()
  renderer.setScissorTest(false)
  if (!coastFieldReady.value) {
    renderer.setRenderTarget(coastField)
    renderer.render(coastBaker, camera)
    coastFieldReady.value = true
  }
  renderer.setClearColor(0, 0)
  scene.overrideMaterial = terrainBakeLighting
  for (const { batch } of batchMaterials) batch.visible = batch.userData.terrain || batch.userData.paving
  renderer.setRenderTarget(terrainLightMap)
  renderer.render(scene, camera)
  renderer.setRenderTarget(null)
  for (const { batch } of batchMaterials) batch.visible = true
  scene.overrideMaterial = lighting
  renderer.setScissorTest(scissor)
  renderer.setClearColor(0x090c10, 1)
  terrainLightReady.value = true
}

// Wind carries steam away from each stack in world space. A depth-tested
// cloud of soft parcels shares the opaque pass's depth buffer in every view.
const atmosphere = new T.Scene()
let renderVapor
{
  // Carry the emission point through the same station and assembly
  // dimensions as the rim. It stays centred when a stack is rescaled.
  function vent(id, p) {
    const k = 19 * id * 4
    for (let i = 0; i < 3; i++) {
      const u = (p[i] - stationData[k + i]) / stationData[k + 4 + i]
      const j = Math.max(0, Math.min(15, Math.floor(u)))
      const a = stationData[k + 8 + 4 * j + i],
        b = stationData[k + 12 + 4 * j + i]
      p[i] += a + (b - a) * Math.max(0, Math.min(1, u - j))
    }
    const [x, z, height, , dx, dz, dy, angle, sx, sz, tx, tz, mid, leanX, leanZ, lift] = profileData.slice(
      id * 16,
      id * 16 + 16,
    )
    const t = Math.max(0, Math.min(1, p[1] / height)),
      a = Math.max(0, Math.min(1, (t - 0.29) / 0.66))
    const top = a * a * (3 - 2 * a)
    const u = (p[0] - x) * (1 + sx + tx * top) + leanX * top,
      v = (p[2] - z) * (1 + sz + tz * top) + leanZ * top
    const c = Math.cos(angle),
      sn = Math.sin(angle)
    return [x + dx + u * c + v * sn, p[1] * (1 + dy) + mid * 4 * t * (1 - t) + lift * top, z + dz - u * sn + v * c]
  }
  const anchors = [vent(65, [-809.16, 167.71, -166.48]), vent(66, [-806.26, 169.12, -269.82])]
  const geometry = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(2, 2)
  geometry.setIndex(quad.index)
  geometry.setAttribute('position', quad.attributes.position)
  const params = [],
    origins = []
  const count = 216
  for (const xyz of anchors)
    for (let i = 0; i < count; i++) {
      origins.push(...xyz)
      params.push((i + rand()) / count, rand() * 6.28, rand() * 6.28, rand())
    }
  geometry.setAttribute('origin', new T.InstancedBufferAttribute(new Float32Array(origins), 3))
  geometry.setAttribute('drift', new T.InstancedBufferAttribute(new Float32Array(params), 4))
  geometry.instanceCount = 2 * count
  const vapor = new T.ShaderMaterial({
    uniforms: { time, noiseMap: { value: noiseMap }, coverageScale: { value: 1 } },
    transparent: true,
    depthWrite: false,
    depthTest: true,
    vertexShader: `
   attribute vec3 origin;
   attribute vec4 drift;
   uniform float time;
   varying vec2 uv0;
   varying float opacity;
   varying vec2 phase;
   varying vec3 steamLight;
   void main(){
    float t=fract(drift.x+time*.063);
    float d=355.*t;
    float radius=5.1+46.*t;
    float rise=16.*(1.-exp(-d*.072))+2.88*sqrt(d);
    vec3 center=origin+vec3(-.72*d,rise,.693*d);
    float curl=sin(t*19.-time*.84);
    center+=radius*smoothstep(0.,.122,t)*vec3(.69*sin(drift.y),.79*sin(drift.z)+.24*curl,.87*cos(drift.y));
    center.y+=5.*smoothstep(0.,.18,t)*sin(13.*t+time*.48);
    vec4 p=viewMatrix*vec4(center,1.);
    uv0=position.xy;
    p.xy+=uv0*radius*(.89+.65*drift.w);
    gl_Position=projectionMatrix*p;
    opacity=(.224-.148*t)*(1.-smoothstep(.46,1.,t))*(.44+.56*smoothstep(0.,.04,t));
    phase=drift.yz+vec2(.045*time,.028*time);
    float warm=.87+.093*sin(drift.z)+.063*curl;
    steamLight=vec3(.816,.758,.655)*warm;
   }`,
    fragmentShader: `
   varying vec2 uv0,phase;
   varying float opacity;
   varying vec3 steamLight;
   uniform float coverageScale;
   uniform highp sampler2D noiseMap;
   float randomSteam(vec2 p){
    vec3 u=fract(vec3(p.xyx)*vec3(.1027,.091,.0942));
    u+=dot(u,u.zyx+31.7);
    return fract((u.x+u.y)*u.z);
   }
   float turbulence(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    if(coverageScale>1.)return texture2D(noiseMap,(i+f+.5)/256.).r;
    return mix(mix(randomSteam(i),randomSteam(i+vec2(1.,0.)),f.x),
        mix(randomSteam(i+vec2(0.,1.)),randomSteam(i+vec2(1.)),f.x),f.y);
   }
   void main(){
    float a=max(0.,1.-dot(uv0,uv0));
    vec2 p=uv0*3.4+phase*6.;
    float disturbance=.55*turbulence(p)+.31*turbulence(p*2.7)+.14*turbulence(p*6.6);
    float coverage=smoothstep(.15,.83,disturbance+.219*a);
    float alpha=a*a*opacity*coverage;
    gl_FragColor=vec4(steamLight+.074*uv0.y,coverageScale==1.?alpha:1.-pow(1.-alpha,coverageScale));
   }`,
  })
  const clouds = new T.Mesh(geometry, vapor)
  clouds.frustumCulled = false
  atmosphere.add(clouds)
  const sparse = new T.InstancedBufferGeometry()
  sparse.setIndex(quad.index)
  sparse.setAttribute('position', quad.attributes.position)
  for (const [name, source, size] of [
    ['origin', origins, 3],
    ['drift', params, 4],
  ]) {
    const data = []
    for (let i = 0; i < geometry.instanceCount; i += 3) data.push(...source.slice(i * size, (i + 1) * size))
    sparse.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(data), size))
  }
  sparse.instanceCount = geometry.instanceCount / 3
  renderVapor = (renderer, camera, fullQuality) => {
    clouds.geometry = fullQuality ? geometry : sparse
    vapor.uniforms.coverageScale.value = fullQuality ? 1 : 3
    renderer.render(atmosphere, camera)
  }
}
// Resolve subpixel seams and narrow highlights at the end of the scene
// pass when inspecting the scene at full quality.
const optics = new T.Scene()
const sensor = new T.WebGLRenderTarget(1, 1, { minFilter: T.LinearFilter, magFilter: T.LinearFilter })
sensor.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType)
const lens = new T.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  uniforms: {
    exposureFrame: { value: sensor.texture },
    cameraDepth: { value: sensor.depthTexture },
    depthProjection: { value: new T.Vector3() },
    pixel: { value: new T.Vector2() },
  },
  vertexShader: `
 varying vec2 coord;
 void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `
 uniform sampler2D exposureFrame;
 uniform vec2 pixel;
 varying vec2 coord;
 ${contactGlsl}
 vec3 glare(vec2 uv){
  vec3 c=texture2D(exposureFrame,uv).rgb;
  return c*smoothstep(.70,1.,dot(c,vec3(.21,.72,.07)));
 }
 void main(){
  vec2 step0=pixel*vec2(.31,.28);
  vec3 c=(texture2D(exposureFrame,coord+step0).rgb+
          texture2D(exposureFrame,coord-step0).rgb+
          texture2D(exposureFrame,coord+vec2(step0.x,-step0.y)).rgb+
          texture2D(exposureFrame,coord+vec2(-step0.x,step0.y)).rgb)*.25;
  vec2 d=vec2(1.,0.);
  vec3 glow=vec3(0.),local=vec3(0.);
  for(int j=0;j<12;j++){
   vec3 near=texture2D(exposureFrame,coord+pixel*d*(1.15+.46*float(j))).rgb;
   local+=near;
   glow+=near*smoothstep(.70,1.,dot(near,vec3(.21,.72,.07)));
   d=mat2(-.737,.676,-.676,-.737)*d;
  }
  vec2 relief=reliefShading();
  c*=1.-.104*relief.x;
  c+=vec3(.045,.054,.062)*relief.y*smoothstep(.11,.57,c);
  c+=(1.-c)*glow*.008;
  // Fine contrast for the stacks, coping stones and brushed steel.
  float edge=dot(c-local/12.,vec3(.24,.68,.08));
  c+=.061*clamp(edge,-.123,.164);
  c+=.006*smoothstep(.28,.62,c)-.006*(1.-smoothstep(.20,.36,c));
  gl_FragColor=vec4(c,1.);
 }`,
})
const screenQuad = new T.Mesh(new T.PlaneGeometry(2, 2), lens)
screenQuad.frustumCulled = false
optics.add(screenQuad)
const screenSize = new T.Vector4()
const liveGeometry = world.children.flatMap(mesh => {
  const full = mesh.geometry,
    indices = full.userData.liveIndices
  if (!indices) return []
  const reduced = new T.BufferGeometry()
  for (const [name, attribute] of Object.entries(full.attributes)) reduced.setAttribute(name, attribute)
  reduced.setIndex(indices)
  return [{ mesh, full, reduced }]
})
const coastBatches = liveGeometry.filter(({ full }) => full.userData.coastline)
// Separate dense fields into frustum-cullable instance batches. The
// padding covers the fitted bush dimensions and full sway of the crown.
const vegetationTiles = new T.Group()
vegetationTiles.visible = false
scene.add(vegetationTiles)
const tiledVegetation = liveGeometry.filter(({ mesh }) => mesh.userData.vegetation && mesh.count >= 240)
for (const { mesh, reduced } of tiledVegetation) {
  const cells = new Map(),
    matrix = new T.Matrix4(),
    color = new T.Color()
  const stock = reduced.attributes.stock
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix)
    const key = Math.floor(matrix.elements[12] / 410) + ',' + Math.floor(matrix.elements[14] / 410)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(i)
  }
  for (const indices of cells.values()) {
    const geometry = new T.BufferGeometry()
    for (const [name, attribute] of Object.entries(reduced.attributes)) geometry.setAttribute(name, attribute)
    geometry.setIndex(reduced.index)
    const grades = new T.InstancedBufferAttribute(new Float32Array(indices.length * 2), 2)
    geometry.setAttribute('stock', grades)
    const tile = new T.InstancedMesh(geometry, vegetationLighting, indices.length)
    for (const [i, index] of indices.entries()) {
      mesh.getMatrixAt(index, matrix)
      mesh.getColorAt(index, color)
      tile.setMatrixAt(i, matrix)
      tile.setColorAt(i, color)
      grades.setXY(i, stock.getX(index), stock.getY(index))
    }
    tile.computeBoundingSphere()
    tile.boundingSphere.radius += 92
    vegetationTiles.add(tile)
  }
}
export function drawWorld(renderer, camera, metrics, fullQuality = true, zoom = 1) {
  setLiveMaterials(!fullQuality)
  renderer.getViewport(screenSize)
  const w = screenSize.z * renderer.getPixelRatio(),
    h = screenSize.w * renderer.getPixelRatio()
  if (!fullQuality) {
    if (!terrainLightReady.value) bakeTerrainLight(renderer, camera)
    metrics?.resolution(Math.round(w), Math.round(h))
    for (const { mesh, reduced } of liveGeometry) mesh.geometry = reduced
    for (const { mesh } of coastBatches) mesh.renderOrder = 1
    const useTiles = zoom > 1.8
    if (useTiles) for (const { mesh } of tiledVegetation) mesh.visible = false
    vegetationTiles.visible = useTiles
    scene.overrideMaterial = null
    renderer.autoClear = false
    renderer.render(scene, camera)
    vegetationTiles.visible = false
    if (useTiles) for (const { mesh } of tiledVegetation) mesh.visible = true
    scene.overrideMaterial = lighting
    for (const { mesh } of coastBatches) mesh.renderOrder = 0
    for (const { mesh, full } of liveGeometry) mesh.geometry = full
    metrics?.record('scene', renderer.info.render)
    renderVapor(renderer, camera, false)
    metrics?.record('other', renderer.info.render)
    renderer.autoClear = true
    return
  }
  const sample = Math.max(1, Math.min(1.5, Math.sqrt(5400000 / (w * h))))
  sensor.setSize(Math.round(w * sample), Math.round(h * sample))
  metrics?.resolution(sensor.width, sensor.height)
  lens.uniforms.pixel.value.set(1 / w, 1 / h)
  const projection = camera.projectionMatrix.elements
  lens.uniforms.depthProjection.value.set(projection[10], projection[14], 0.5 * h * projection[5])
  renderer.setRenderTarget(sensor)
  renderer.render(scene, camera)
  // The vendored Three.js resets renderer.info on each render call.
  metrics?.record('scene', renderer.info.render)
  renderer.autoClear = false
  renderVapor(renderer, camera, true)
  metrics?.record('other', renderer.info.render)
  renderer.setRenderTarget(null)
  renderer.render(optics, camera)
  metrics?.record('other', renderer.info.render)
  renderer.autoClear = true
}
