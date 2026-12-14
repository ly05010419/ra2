 // Low-order angular response of the rolled finish. Each scalar multiplies
 // one reflected light source. No position or mesh UV enters this model.
 uniform highp sampler2D lobeMap;
#ifdef STRUCTURES_ONLY
 uniform highp sampler2D lobeRamp;
#endif
 vec4 lobeAngles(vec3 normal,vec3 eyeDir,vec3 incident){
  vec3 roll=reflect(-eyeDir,normal);
  vec3 mu=clamp(vec3(normal.y,roll.y,dot(incident,normal)),-1.,1.);
  float heading=atan(normal.z,normal.x+1.e-6);
  return vec4(.5+asin(mu)/3.14159265,.5+heading/6.28318531);
 }
 vec4 lobeStrength(vec3 normal,float direct,float ambient){
  float tangent=length(normal.xz);
  // Diffuse sky, sky in the mirror direction, solar and side return.
  return vec4(.37+.63*ambient,ambient,direct,tangent*ambient);
 }
 vec3 lobeResponse(vec4 angles,vec4 strength,int swatch){
  vec4 index=12.*clamp(angles,0.,1.);
#ifdef STRUCTURES_ONLY
  vec4 gain;
  for(int j=0;j<4;j++){
   vec2 uv=vec2(index[j]+.5,float(swatch)+.5)/vec2(13.,1024.);
   gain[j]=(texture2D(lobeRamp,uv)[j]-128./255.)*strength[j];
  }
#else
  ivec4 low=min(ivec4(index),ivec4(11));
  vec4 t=index-vec4(low);
  vec4 gain;
  for(int j=0;j<4;j++){
   int bin=low[j];
   float a=texelFetch(lobeMap,ivec2(bin,swatch),0)[j];
   float b=texelFetch(lobeMap,ivec2(bin+1,swatch),0)[j];
   gain[j]=mix(a,b,t[j])*strength[j];
  }
#endif
  vec3 light=gain.x*vec3(.92,.97,1.)+gain.y*vec3(.82,.92,1.)
            +gain.z*vec3(1.,.945,.84)+gain.w*vec3(.97,.98,1.);
  return clamp(light,vec3(-.14),vec3(.14));
 }
 // Resolve incoming side light against the scene elevation buffer. Probe
 // the same eight world directions at the scale of a trim, a bay and a
 // building. The far side of the object contributes much less to a face.
 uniform highp sampler2D shelterMap;
 vec4 sideCover(vec3 p,vec3 normal,int sector){
  vec2 dir=sector%2==0?vec2(1.,0.):vec2(-1.,0.);
  float r=sector<2?6.:(sector<4?21.:57.);
  vec4 hidden;
  for(int j=0;j<4;j++){
   vec2 offset=dir*r+1.1*normal.xz;
   vec2 here=.5+(p.xz+offset)/3100.;
   float height=unpackH(texture2D(heights,here))-p.y;
   float facing=.36+.64*max(0.,dot(dir,normal.xz)+.36*normal.y);
   hidden[j]=min(1.,facing)*smoothstep(-.04,1.3,height/r);
   dir=mat2(.70710678,.70710678,-.70710678,.70710678)*dir;
  }
  return hidden;
 }
 float exposureSample(int j,int swatch){
  return texelFetch(shelterMap,ivec2(6+j/4,swatch),0)[j%4];
 }
 vec3 sideLight(vec3 p,vec3 normal,int swatch,float elevation,float ambient,float direct){
  float occlusion=0.;
  int stride=realtimeRendering?2:1;
  for(int i=0;i<6;i+=stride){
   vec4 response=texelFetch(shelterMap,ivec2(i,swatch),0);
   if(realtimeRendering)response+=texelFetch(shelterMap,ivec2(i+1,swatch),0).zwxy;
#ifdef STRUCTURES_ONLY
   float radius=i==0?6.:(i==2?21.:57.);
   vec2 face=1.1*normal.xz;
   vec2 u=.5+(p.xz+face+vec2(radius,0.))/3100.;
   vec2 v=.5+(p.xz+face+vec2(0.,radius))/3100.;
   vec2 height=vec2(unpackH(texture2D(heights,u)),unpackH(texture2D(heights,v)))-p.y;
   vec2 blocked=smoothstep(vec2(-.04),vec2(1.3),height/radius);
   float a=blocked.x*min(1.,.36+.64*max(0.,normal.x+.36*normal.y));
   float b=blocked.y*min(1.,.36+.64*max(0.,normal.z+.36*normal.y));
   occlusion+=dot(response,vec4(a,.75*a+.25*b,.25*a+.75*b,b));
#else
   occlusion+=dot(response,sideCover(p,normal,i));
#endif
  }
  // Surface weathering varies from the damp plinth to the ventilated
  // roof. All panels of one paint share a continuous vertical profile.
  float t=11.*clamp(elevation,0.,1.);
  int j=min(int(t),10);
  float ageing=mix(exposureSample(j,swatch),exposureSample(j+1,swatch),t-float(j));
  float lit=.53+.27*ambient+.2*direct;
  float gain=clamp(occlusion,-.098,.098);
  return gain*vec3(.90,.955,1.)+ageing*lit*vec3(.99,.967,.92);
 }
 // A batch of machined stock has a single finish on every face. The four
 // cubic curves are functions of light direction, never model position.
 uniform highp sampler2D milledMap;
 vec3 machining(vec4 angles,vec4 flux,int batch,vec3 normal){
  ivec2 start=ivec2((batch%128)*4,batch/128);
#ifndef STRUCTURES_ONLY
  float heading=angles.w*6.28318531;
#endif
  vec4 a=vec4(angles.xyz,0.);
  vec4 b=1.-a;
  vec4 f0=b*b*b, f1=3.*b*b*a, f2=3.*b*a*a, f3=a*a*a;
#ifdef STRUCTURES_ONLY
  vec2 heading=-normalize(normal.xz+vec2(1.e-6,0.));
  f0.w=heading.x;f1.w=heading.y;
  f2.w=heading.x*heading.x-heading.y*heading.y;f3.w=2.*heading.x*heading.y;
#else
  f0.w=cos(heading);f1.w=sin(heading);
  f2.w=cos(2.*heading);f3.w=sin(2.*heading);
#endif
  vec4 levels=f0*texelFetch(milledMap,start,0)
             +f1*texelFetch(milledMap,start+ivec2(1,0),0)
             +f2*texelFetch(milledMap,start+ivec2(2,0),0)
             +f3*texelFetch(milledMap,start+ivec2(3,0),0);
  levels*=flux;
  vec3 gain=levels.x*vec3(.92,.97,1.)+levels.y*vec3(.82,.92,1.)
           +levels.z*vec3(1.,.945,.84)+levels.w*vec3(.97,.98,1.);
  return clamp(gain,vec3(-.085),vec3(.085));
 }
