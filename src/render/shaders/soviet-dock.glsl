uniform mat4 dockFrame;
float dockCover(vec3 p,vec3 n,float radius){
  vec3 uvw=(p+n*radius+vec3(480.,36.,720.))/vec3(960.,816.,1440.);
  return textureLod(factoryVolume,uvw,log2(radius/6.)).a;
}

vec3 dockSurface(vec3 normal,vec3 eye,float sun,float ambient,float grain){
  vec3 p=(dockFrame*vec4(wp,1.)).xyz;
  vec3 n=normalize(mat3(dockFrame)*normal);
  vec3 v=normalize(mat3(dockFrame)*eye);
  float contact=.66*dockCover(p,n,10.)+.79*dockCover(p,n,22.)+.93*dockCover(p,n,50.);
  vec3 c=factoryFinish(p,n,v,contact,sun,ambient,grain);
  // Warm deck bounce lifts the shadowed faces of the lattice.
  c+=paint*(.085+.08*max(0.,n.x))*(1.-.6*min(contact,1.));
  float stain=fb(p.xz*.08+p.y*vec2(.024,.017));
  float rust=smoothstep(.6,.79,stain+.08*grain);
  c=mix(c,c*vec3(.69,.38,.22),rust*.43);
  return c*mix(vec3(.48,.53,.58),vec3(1.),smoothstep(8.,45.,p.y+stain*15.));
}

uniform mat4 launchFrame,cruiserFrame;
vec3 boatSurface(vec3 normal,vec3 eye,float sun,float ambient,float grain){
  mat4 frame=poseId==78.?launchFrame:cruiserFrame;
  vec3 p=(frame*vec4(wp,1.)).xyz;
  vec3 n=normalize(mat3(frame)*normal);
  vec3 v=normalize(mat3(frame)*eye);
  float occlusion=(1.-smoothstep(35.,49.,p.y))*(1.-smoothstep(25.,44.,abs(p.z)));
  vec3 c=factoryFinish(p,n,v,occlusion*.51,sun,ambient,grain);
  float rim=smoothstep(.15,.55,length(fwidth(normal)));
  vec2 uv=p.xz+p.y*vec2(.31,.91);
  float salt=fb(uv*.78);
  float worn=smoothstep(.62,.85,.58*salt+.42*fb(uv*.2));
  float streak=fb(uv*vec2(.17,.8));
  float grime=smoothstep(.57,.84,streak*.56+salt*.44);
  c=mix(c,c*vec3(.59,.38,.23),min(1.,worn+grime*.72));
  vec3 r=reflect(-v,n);
  float glint=pow(max(0.,dot(r,normalize(vec3(.33,.79,.51)))),12.);
  c+=glint*vec3(.43,.43,.41)*smoothstep(.2,.8,paint.r);
  if(paint.b>paint.r+.04)c+=vec3(.06,.08,.17)*smoothstep(.13,.5,r.y);
  if(p.y<36.)c*=.84+.13*salt;

  c+=vec3(.18,.17,.14)*rim*(salt+.24);
  c*=mix(vec3(.48,.57,.64),vec3(1.),smoothstep(0.,15.,p.y+salt*3.));
  return c;
}

vec3 waterline(vec3 sea,mat4 frame,float halfLength,vec3 eye,vec2 waves){
  vec2 q=(frame*vec4(wp,1.)).xz;
  if(abs(q.x)>halfLength+42.||abs(q.y)>100.) return sea;
  float t=q.x/halfLength;
  float radius=41.-34.*pow(max(t,0.),3.);
  vec2 edge=abs(q)-vec2(halfLength-16.,radius);
  float dist=length(max(edge+12.,0.))+min(max(edge.x,edge.y)+12.,0.)-12.;
  float foam=1.-smoothstep(1.,16.,abs(dist+waves.x*24.));
  sea*=.57+.43*smoothstep(-6.,38.,dist+waves.x*56.);
  // Break the reflected red stern and pale wheelhouse into short wavelets.
  vec2 look=normalize((mat3(frame)*eye).xz);
  vec2 image=q-look*36.+waves.x*55.;
  float reflected=1.-smoothstep(.66,1.15,length(image/vec2(halfLength,52.)));
  vec3 tint=mix(vec3(.44,.07,.045),vec3(.53,.49,.42),smoothstep(-.6,.1,t));
  sea=mix(sea,tint,reflected*(.09+.25*waves.y));
  return sea+vec3(.38,.47,.49)*foam*smoothstep(.39,.8,waves.y+waves.x*.48);
}

vec3 dockContact(vec3 sea,vec3 eye,vec2 waves){
  sea=waterline(sea,launchFrame,142.,eye,waves);
  sea=waterline(sea,cruiserFrame,210.,eye,waves);
  vec2 q=(dockFrame*vec4(wp,1.)).xz;
  if(length(q)>740.)return sea;
  vec2 ray=normalize((mat3(dockFrame)*eye).xz);
  float dist=length(abs(q)-274.)-51.,reflection=1000.;
  for(int i=0;i<4;i++){
    vec2 d=q-274.*vec2(i<2?-1.:1.,i%2==0?-1.:1.);
    float run=clamp(dot(ray,d),0.,250.);
    reflection=min(reflection,length(d-ray*run)-49.+run*.18);
  }
  float wake=1.-smoothstep(0.,36.,dist+waves.x*42.);
  float dark=1.-smoothstep(-18.,45.,reflection+waves.x*255.);
  vec2 under=abs(q+waves.x*50.);
  sea*=1.-.33*dark-.22*wake-.47*(1.-smoothstep(218.,374.,max(under.x,under.y)));
  sea+=wake*vec3(.51,.55,.57)*smoothstep(.57,.82,waves.y+waves.x*.58);
  return sea;
}
