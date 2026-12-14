 uniform highp sampler2D cameraDepth;
 // Recover positive eye distance from the perspective projection matrix.
 // The footprint of a world-space detail shrinks with distance.
 uniform vec3 depthProjection;
 vec2 reliefShading(){
  ivec2 dims=textureSize(cameraDepth,0);
  ivec2 origin=ivec2(floor(coord*vec2(dims)));
  float center=texelFetch(cameraDepth,origin,0).r;
  vec2 dir=vec2(.969,.247);
  float occlusion=0.,bevel=0.;
  float eyeDepth=depthProjection.y/(2.*center-1.+depthProjection.x);
  float sceneScale=depthProjection.z/eyeDepth;
  float pixelWorld=1./sceneScale;
  for(int j=0;j<9;j++){
   float radius=max(1.1*pixelWorld,1.3+float(j*j)*.132);
   // Exact texel symmetry avoids quantization bands on oblique surfaces.
   ivec2 step0=ivec2(round(dir*radius*sceneScale*pixel*vec2(dims)));
   ivec2 a=clamp(origin-step0,ivec2(0),dims-1),b=clamp(origin+step0,ivec2(0),dims-1);
   vec2 neighbors=vec2(texelFetch(cameraDepth,a,0).r,texelFetch(cameraDepth,b,0).r);
   vec2 dz=eyeDepth-depthProjection.y/(2.*neighbors-1.+depthProjection.x);
   vec2 horizon=dz*inversesqrt(radius*radius+dz*dz);
   vec2 range=1.-smoothstep(vec2(9.+1.5*radius),vec2(16.+2.7*radius),abs(dz));
   float delta=(horizon.x+horizon.y)*range.x*range.y;
   float t=(1.-.05*float(j));
   occlusion+=t*smoothstep(.15,.83,delta);
   bevel+=t*smoothstep(.17,.95,-delta);
   dir=mat2(-.737,.676,-.676,-.737)*dir;
  }
  return vec2(occlusion,bevel)/7.2;
 }
