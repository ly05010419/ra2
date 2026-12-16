uniform mat4 unitMotion[15],vehicleFrames[7];
float treadCover(vec3 p,vec3 n,float radius){
  vec3 coord=(p+n*radius)/.8+vec3(96.,6.,88.);
  return textureLod(yardVolume,coord/vec3(192.,128.,176.),log2(radius/.8)).a;
}
vec3 vehicleSurface(vec3 n,vec3 eye,float sun,float ambient,float grain){
  bool heavy=poseId<=53.;
  bool miner=poseId==57.||poseId==58.;
  int slot=clamp(int(poseId)-52,0,6);
  mat4 motion=unitMotion[slot];
  mat4 frame=vehicleFrames[slot];
  mat3 toLocal=mat3(frame)*transpose(mat3(motion));
  vec3 p=toLocal*(wp-motion[3].xyz)+frame[3].xyz;
  vec3 N=normalize(toLocal*n);
  vec2 st=p.xz+p.y*vec2(.72,1.42);
  float cover=heavy?.7*treadCover(p,N,1.3)+.77*treadCover(p,N,2.7)+treadCover(p,N,6.):0.;
  float ao=(1.-.7*min(1.,cover))*(.9+.1*ambient)*(.88+.12*sun);
  float fleck=fb(st*3.),dust=fb(st*.71);
  float key=max(0.,dot(n,normalize(vec3(.39,.89,.24))));
  vec3 r=reflect(-eye,n);
  float edge=pow(1.-clamp(dot(n,eye),0.,1.),3.);
  float flash=pow(max(0.,dot(r,normalize(vec3(-.72,.63,.24)))),14.);
  float strip=pow(max(0.,cos(atan(r.x,r.z)-.23)),38.);
  float gleam=pow(max(0.,dot(n,normalize(vec3(.19,.62,.75)))),34.);
  float spec=.17*smoothstep(-.4,.74,r.y)+.67*flash+.43*strip+.34*edge+.7*gleam;
  bool red=paint.r>paint.g*2.;
  bool gold=miner && paint.r>paint.b*1.65 && !red;
  // Stains and abrasion use vehicle coordinates, so the finish travels with the model.
  float patina=fb(st*.21),pits=fb(st*5.7);
  float wear=smoothstep(.57,.74,.38*fleck+.32*dust+.3*pits);
  float rim=smoothstep(.08,.38,length(fwidth(n)));
  float abrasion=smoothstep(.56,.85,n2(st*vec2(.35,8.3))*.67+.33*fleck);
  float chip=smoothstep(.53,.71,pits*.48+dust*.32+patina*.2);
  vec3 color=paint*(.46+.6*key+.14*sun+(red?.115:0.));
  float exposure=red?.97:heavy?.74:.81;
  if(gold){
    color=paint*(.38+.39*key+.24*max(0.,n.y)+.12*sun);
    color+=vec3(.82,.58,.21)*(.18+.71*strip+.36*gleam);
  }
  color*=exposure*(1.+.39*(patina-.5)+.37*(dust-.5)+.26*(fleck-.5)+.12*(grain-.5));
  color=mix(color,vec3(.34,.181,.085),wear*(gold?.53:.66));
  color+=vec3(1.,.98,.96)*(spec*(red?.37:heavy?.57:.61)+.45*rim)*smoothstep(.078,.39,paint.r);
  color+=vec3(.77,.7,.56)*(.19*abrasion+.43*chip*rim);
  if(!red&&paint.r>.14)color+=.15*pow(max(0.,dot(n,normalize(vec3(-.72,.44,.49)))),17.);
  if(!red)color+=.21*pow(max(0.,dot(n,normalize(vec3(.4,.55,.72)))),22.);
  color*=ao*(1.-.26*min(1.,cover)*dust);
  return min(color,vec3(.88))+.12*(1.-exp(-8.*max(color-.88,vec3(0.))));
}
