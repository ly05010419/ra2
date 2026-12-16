uniform highp sampler3D yardVolume;
uniform mat4 yardFrame;
float hullCover(vec3 q,float span){
  vec3 uvw=(q+vec3(336.,18.,312.))/vec3(672.,480.,624.);
  return textureLod(yardVolume,uvw,log2(span/3.)).r;
}
vec3 shipyardSurface(vec3 normal,vec3 eye){
  vec3 q=(yardFrame*vec4(wp,1.)).xyz;
  vec3 n=normalize(mat3(yardFrame)*normal);
  vec3 v=normalize(mat3(yardFrame)*eye);
  vec3 key=normalize(vec3(.94,.74,.29));
  float shelter=clamp(.65*hullCover(q+n*6.,6.)+.83*hullCover(q+n*13.,13.)+hullCover(q+n*30.,30.),0.,1.);
  float ao=1.-.77*shelter;
  float shadow=0.;
  for(int i=1;i<=9;i++){
    float s=float(i);
    shadow+=hullCover(q+n*4.+key*(4.*s+s*s*1.35),3.+s*s*.15);
  }
  float lit=exp(-2.*shadow);
  float up=max(0.,n.y);
  float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
  vec3 refl=reflect(-v,n);
  float glint=max(dot(n,normalize(v+key)),0.);
  vec2 st=q.xz+q.y*vec2(.31,1.51);
  float stain=fb(st*.13)-.5;
  float grain=hash2(floor(st*1.54))-.5;
  float streak=fb(vec2((q.x-q.z)*.71,q.y*.043))-.5;
  bool blue=paint.b>paint.r+.14;
  bool brass=paint.r>paint.b+.29;
  float top=up*up;
  vec3 shade=vec3(.39,.448,.5)*(.93+.49*up+.15*edge)*ao;
  vec3 sun=vec3(1.,.823,.67)*sqrt(max(dot(n,key),0.)*lit)*(.78+.22*ao);
  vec3 tint=paint*(.946+stain*.15+grain*.124+streak*(.27-.18*top));
  vec3 c=tint*(shade+sun*(1.-.61*top));
  // Brushed metal catches elongated reflections on the turned walls.
  float strip=pow(max(0.,dot(normalize(refl.xz),normalize(vec2(.8,.6)))),30.);
  float narrow=pow(max(0.,dot(normalize(refl.xz),normalize(vec2(.44,.9)))),150.);
  c+=ao*(.125*strip+.074*narrow+.105*edge+.09*max(refl.y,0.))*paint.r;
  c+=vec3(1.,.93,.77)*lit*(.24*pow(glint,18.)+.83*pow(glint,92.));
  if(blue){
    c=mix(c,vec3(dot(c,vec3(.3,.57,.13))),.24)+vec3(.058,.093,.132)*ao*(up+.32*lit);
    c+=.074*grain+.14*edge;
  }
  if(!blue&&!brass){
    c+=vec3(.082,.045,.011)*lit*(1.-up)*paint.r;
    c+=vec3(.005,.036,.09)*top*paint.r;
    c-=.095*top*paint.r;
    c+=.09*pow(max(0.,dot(n,normalize(vec3(-.72,.09,.69)))),50.)*ao;
  }
  if(q.y>=184.&&q.y<190.&&length(q.xz)>120.&&top>.95)
    c*=vec3(1.11,1.18,1.21)*(.97+.22*dot(refl.xz,vec2(.73,.65)));
  if(brass)c+=paint*vec3(.36,.34,.31)*(.98-.65*lit)*(.4+.6*ao);
  if(q.y>220.&&!blue&&!brass)c+=vec3(.158,.146,.11)*paint.r;
  if(q.y<34.){
    float barnacles=fb(st*.34);
    float wet=1.-smoothstep(4.,17.,q.y+stain*22.+streak*9.+barnacles*3.);
    c=mix(c*vec3(1.,.97,.94),vec3(.08,.084,.057)+.08*grain,wet*.85);
  }
  return c;
}

// The four feet cast reflections and break the surrounding waves.
uniform vec2 moorings[4];
vec3 dockContact(vec3 sea,vec3 eye,vec2 waves){
  vec2 q=(yardFrame*vec4(wp,1.)).xz;
  float distanceToDock=length(q);
  if(distanceToDock>600.)return sea;
  float noise=waves.x,ripple=waves.y;
  vec2 ray=normalize((mat3(yardFrame)*eye).xz);
  float dist=1000.,reflection=1000.;
  for(int i=0;i<4;i++){
    vec2 d=q-moorings[i];
    dist=min(dist,length(d)-77.);
    float run=clamp(dot(ray,d),0.,270.);
    reflection=min(reflection,length(d-ray*run)-72.+run*.21);
  }
  float wake=1.-smoothstep(0.,35.,dist+noise*46.);
  float dark=1.-smoothstep(-25.,45.,reflection+noise*300.);
  sea*=1.-.36*dark-.25*wake-.49*(1.-smoothstep(95.,205.,distanceToDock));
  sea+=wake*vec3(.5,.54,.56)*smoothstep(.57,.82,ripple+noise*.58);
  return sea;
}
