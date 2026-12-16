
 uniform highp sampler2D samples,temperMap;
 attribute vec2 stock; attribute float sheet;
 #include <tidal/nursery>
 #include <tidal/sections>
 #include <tidal/profile>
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
 uniform mat4 unitMotion[#include <tidal/motion-count>];
 uniform vec4 strides[6];
 #include <tidal/noise>#include <tidal/ocean-field>#include <tidal/swell>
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
  if(#include <tidal/rigid-pose>){
   mat4 motion=unitMotion[#include <tidal/rigid-slot>];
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
#include <tidal/yard-round>  if(sheet<-1.5&&time!=0.&&pass==0)bendCloth(localPosition,localNormal,-sheet-2.);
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
   #include <tidal/finish-sampling>
  }
#endif
  // Local coordinates come directly from the unit concrete box.
  localStation=slab?vec3(position.x+.5,stock.y-31.,position.z+.5):vec3(0.);
  if(sheetID==-1.)localStation=vec3(position.x,0.,position.z);
  if(excludeMoving&&((poseId>=32.&&poseId<=37.)||(poseId>=52.&&poseId<=58.)#include <tidal/vessel-shadow>)){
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
 