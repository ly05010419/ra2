 uniform highp sampler2D profileMap;
 // Return the slope and the value of the smooth height transition.
 vec2 easeProfile(float u,float lo,float hi){
  float t=clamp((u-lo)/(hi-lo),0.,1.);
  return vec2(t*t*(3.-2.*t),6.*t*(1.-t)/(hi-lo));
 }
 void assemble(inout vec3 p,inout vec3 n,int id){
  vec4 origin=texelFetch(profileMap,ivec2(0,id),0);
  if(origin.z<1.)return;
  vec4 placement=texelFetch(profileMap,ivec2(1,id),0);
  vec4 size=texelFetch(profileMap,ivec2(2,id),0);
  vec4 contour=texelFetch(profileMap,ivec2(3,id),0);
  vec2 local=p.xz-origin.xy;
  float t=p.y/origin.z;
  vec2 top=easeProfile(t,.29,.95);
  vec2 factor=vec2(1.)+size.xy+size.zw*top.x;
  vec2 slope=(local*size.zw+contour.yz)*top.y/origin.z;
  float a=placement.w,c=cos(a),s=sin(a);
  mat2 rotation=mat2(c,-s,s,c);
  p.xz=rotation*(local*factor+contour.yz*top.x)+origin.xy+placement.xy;
  float arc=clamp(t,0.,1.);
  float midSlope=t>0.&&t<1.?4.-8.*t:0.;
  float dh=1.+placement.z+(contour.x*midSlope+contour.w*top.y)/origin.z;
  p.y=p.y*(1.+placement.z)+4.*contour.x*arc*(1.-arc)+contour.w*top.x;
  // Analytic inverse transpose of the local Jacobian.
  n.xz/=factor;
  n.y=(n.y-dot(slope,n.xz))/dh;
  n.xz=rotation*n.xz;
  n=normalize(n);
 }
