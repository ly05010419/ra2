 uniform highp sampler2D nurseryMap;
 void grow(inout vec3 p,inout vec3 n,int tag){
  vec4 origin=texelFetch(nurseryMap,ivec2(0,tag),0);
  vec4 dims=texelFetch(nurseryMap,ivec2(1,tag),0);
  float heading=dims.w,c=cos(heading),s=sin(heading);
  mat2 rotate=mat2(c,-s,s,c);
  vec3 size=vec3(1.)+dims.xyz;
  p.xz=origin.xy+origin.zw+rotate*((p.xz-origin.xy)*size.xz);
  p.y=(p.y+2.)*size.y-2.;
  n/=size;
  n.xz=rotate*n.xz;
  n=normalize(n);
 }
