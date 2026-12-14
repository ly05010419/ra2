 uniform highp sampler2D stations;
 uniform highp sampler2D bayMap;
 // Evaluate a cell of the structural grid. The same join is shared by
 // adjacent panels, drums, fasteners and ribs, including the hidden side.
 vec3 bay(int row,int i){
  return texelFetch(bayMap,ivec2(i,row),0).xyz;
 }
 void fitBay(inout vec3 p,inout vec3 n,int id,vec3 t,vec3 span){
  // The newer girders have intermediate supports between the old
  // five stations. Reuse the same eight taps on either grid.
  int m=textureSize(bayMap,0).x==125?5:9;
  float rate=float(m-1)/16.;
  span*=.25/rate;
  vec3 u=clamp(t*rate,0.,float(m-1));
  ivec3 cell=min(ivec3(u),ivec3(m-2));
  int i=cell.x+m*(cell.y+m*cell.z),k=i+m*m;
  vec3 f=u-vec3(cell);
  vec3 a=bay(id,i),b=bay(id,i+1),c=bay(id,i+m),d=bay(id,i+m+1);
  vec3 e=bay(id,k),g=bay(id,k+1),h=bay(id,k+m),j=bay(id,k+m+1);
  vec3 x0=mix(a,b,f.x),x1=mix(c,d,f.x);
  vec3 x2=mix(e,g,f.x),x3=mix(h,j,f.x);
  vec3 z0=mix(x0,x1,f.y),z1=mix(x2,x3,f.y);
  p+=mix(z0,z1,f.z);
  vec3 dx=mix(mix(b-a,d-c,f.y),mix(g-e,j-h,f.y),f.z);
  vec3 dy=mix(x1-x0,x3-x2,f.z);
  vec3 dz=z1-z0;
  mat3 jacobian=mat3(1.)+mat3(dx/span.x,dy/span.y,dz/span.z);
  n=normalize(transpose(inverse(jacobian))*n);
 }
 // Monotonic piecewise change of size along a local structural axis. The
 // Jacobian is diagonal; divide the normal by the stretch of each axis.
 vec2 station(int row,int axis,float t){
  int i=int(clamp(floor(t),0.,15.));
  float a=texelFetch(stations,ivec2(i+2,row),0)[axis];
  float b=texelFetch(stations,ivec2(i+3,row),0)[axis];
  return vec2(mix(a,b,clamp(t-float(i),0.,1.)),b-a);
 }
 void dimension(inout vec3 p,inout vec3 n,int id,out vec3 localStation){
  vec4 origin=texelFetch(stations,ivec2(0,id),0);
  if(origin.w<.5){localStation=vec3(0.);return;}
  vec3 unit=texelFetch(stations,ivec2(1,id),0).xyz;
  vec3 t=(p-origin.xyz)/unit;
  localStation=t/16.;
  vec2 x=station(id,0,t.x),y=station(id,1,t.y),z=station(id,2,t.z);
  p+=vec3(x.x,y.x,z.x);
  vec3 corrected=unit+vec3(x.y,y.y,z.y);
  n=normalize(n*unit/corrected);
  if(texelFetch(bayMap,ivec2(0,id),0).w>.5)fitBay(p,n,id,t,4.*corrected);
 }
