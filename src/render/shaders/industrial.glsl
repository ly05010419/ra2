// Dark rolled steel, galvanized storage drums and weathered enamel.
uniform mat4 oilFrame,siloFrame;
uniform vec3 fieldOilOrigins[3];
float industrialCover(vec3 p,vec3 n,float radius,bool oil){
  vec3 uvw=(p+n*radius+vec3(80.,6.,120.))/vec3(160.,136.,240.);
  vec2 field=textureLod(factoryVolume,uvw,log2(radius)).gb;
  return oil?field.y:field.x;
}
vec3 industrialMetal(vec3 n,vec3 eye,float sun,float ambient,float grain){
  bool oil=poseId!=73.;
  vec3 localPos=((oil?oilFrame:siloFrame)*vec4(wp,1.)).xyz;
  // The field wells have the same orientation and scale as the original.
  if(poseId>=80.)localPos=mat3(oilFrame)*(wp-fieldOilOrigins[clamp(int(poseId)-80,0,2)]);
  vec3 p=localPos/(oil?3.5:4.5);
  float cover=.64*industrialCover(p,n,1.35,oil)+.85*industrialCover(p,n,3.3,oil)+.95*industrialCover(p,n,7.,oil);
  // The flag, pump beam, painted braces and concrete keep their original finish.
  if(oil&&paint.r<=paint.b+.045&&paint.b>.16){
    return factoryFinish(localPos,n,eye,cover,sun,ambient,grain);
  }
  vec3 r=reflect(-eye,n);
  float edge=pow(1.-clamp(dot(n,eye),0.,1.),3.);
  vec2 st=wp.xz+wp.y*vec2(.63,1.08);
  float cloud=fb(st*.52),fleck=fb(st*2.9);
  float brush=fb(vec2((wp.x+wp.z)*.4,wp.y*8.));
  float sky=smoothstep(-.3,.95,r.y);
  float light=max(0.,dot(n,normalize(vec3(-.25,.84,.59))));
  float sheen=pow(max(0.,dot(r,normalize(vec3(-.48,.85,.39)))),9.);
  float band=pow(max(0.,cos(atan(r.x,r.z)+1.2)),15.);
  float key=pow(max(0.,dot(r,normalize(vec3(.44,.67,.59)))),22.);
  float wear=smoothstep(.57,.74,.36*cloud+.38*fleck+.26*grain);
  float noise=.98+.25*(cloud-.5)+.19*(fleck-.5)+.16*(brush-.5)+.08*(grain-.5);
  vec3 color=paint*noise*(.5+.36*light+.19*sun+.13*max(n.y,0.));
  bool painted=paint.r>paint.b*1.6;
  float spec=.17*sky+.53*sheen+.31*band+.5*key+.18*edge;
  color+=vec3(.99,.97,.97)*spec*(painted?.34:smoothstep(.09,.75,paint.r));
  if(!oil)color+=paint*.095;
  color=mix(color,vec3(.35,.21,.115),wear*.43);
  color+=.12*smoothstep(.66,.83,fleck)*(.35+light);
  if(paint.r>.98 && paint.g>.73)color=mix(color,paint,.55);
  if(oil&&localPos.y<13.){
    vec2 gap=abs(fract(localPos.xz/57.5+.5)-.5);
    color*=.67+.33*smoothstep(.002,.021,min(gap.x,gap.y));
  }
  color+=smoothstep(.16,.67,length(fwidth(n)))*(.06+.13*fleck);
  color*=mix(.66,1.,ambient)*(.84+.16*sun)*(1.-.6*min(1.,cover));
  float peak=max(color.r,max(color.g,color.b));
  if(peak>.9)color*=(.9+.1*(1.-exp(-10.*(peak-.9))))/peak;
  return color;
}
