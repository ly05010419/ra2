uniform mat4 labFrame,towerFrame;
uniform vec3 towerPositions[5];
float reliefShade(vec3 p,vec3 n,float radius,bool tower){
  vec3 uvw=(p+n*radius+vec3(960.,60.,880.))/vec3(1920.,1280.,1760.);
  vec2 field=textureLod(yardVolume,uvw,log2(radius*.1)).gb;
  return tower?field.y:field.x;
}
vec3 laboratoryMetal(vec3 n,vec3 eye,float sun,float ambient,float grain){
  vec3 r=reflect(-eye,n);
  float edge=pow(1.-clamp(dot(n,eye),0.,1.),3.);
  vec2 st=(wp.xz+wp.y*vec2(.87,1.33));
  float cloud=fb(st*.53),fleck=fb(st*2.7);
  float sky=smoothstep(-.2,.9,r.y);
  float window=pow(max(0.,dot(r,normalize(vec3(.21,.88,.53)))),10.);
  float soft=pow(max(0.,dot(r,normalize(vec3(-.72,.67,.08)))),6.);
  float band=pow(max(0.,cos(atan(r.x,r.z)+1.2)),17.);
  float key=max(0.,dot(n,normalize(vec3(-.23,.9,.42))));
  float shine=.33*sky+.49*window+.57*soft+.36*band+.32*edge;
  float noise=.99+.17*(cloud-.5)+.19*(fleck-.5)+.16*(grain-.5);

  bool tower=poseId>=68.;
  vec3 p=tower?mat3(towerFrame)*(wp-towerPositions[clamp(int(poseId)-68,0,4)]):(labFrame*vec4(wp,1.)).xyz;
  if(tower && paint.b>.99){
    vec3 surface=mix(vec3(.73,.7,.62),vec3(.32,.33,.51),smoothstep(-.94,-.43,r.y));
    surface=mix(surface,vec3(.71,.73,.92),smoothstep(-.16,.85,r.y));
    surface+=vec3(.98,.95,1.)*(.6*window+.09*soft+.39*edge);
    surface+=.32*pow(max(0.,dot(r,normalize(vec3(.25,.36,.91)))),47.);
    surface+=vec3(.15,.05,.22)*band;
    surface+=.26*pow(max(0.,dot(r,normalize(vec3(.57,.36,.91)))),35.);
    surface+=.25*pow(max(0.,dot(r,normalize(vec3(-.2,.87,.43)))),13.);
    surface-=.17*smoothstep(.92,1.,1.-max(0.,dot(n,eye)));
    surface+=.085*fb(r.xy*3.);
    surface+=.37*pow(max(0.,dot(r,normalize(vec3(.71,.61,.22)))),19.);
    float collar=exp(-abs(p.y-922.)*.041);
    surface=mix(surface,vec3(.06,.21,1.),collar*.96);
    surface+=vec3(.38,.62,.94)*collar*pow(max(0.,cos(atan(p.x,p.z)-.4)),10.)*(.93+.22*cos(time*11.));
    float corona=pow(1.-clamp(dot(n,eye),0.,1.),2.);
    surface+=vec3(.02,.19,.73)*corona*(.77+.22*sin(time*15.+p.y*.088));
    return surface*(.925+.085*fb(r.xy*5.))*(1.-.48*smoothstep(.72,.94,-n.y));
  }
  float cover=.64*reliefShade(p,n,14.,tower)+.79*reliefShade(p,n,25.,tower)+.86*reliefShade(p,n,61.,tower);
  float ao=(.82+.18*ambient)*(.89+.11*sun)*(1.-.6*min(1.,cover));
  if(!tower&&p.y<17.5){
    vec2 gap=abs(fract(p.xz/70.)-.5)*70.;
    float seam=min(gap.x,gap.y);
    return paint*(.98+.43*(cloud-.5)+.31*(fleck-.5))*(.54+.46*smoothstep(.03,1.35,seam))*ao;
  }
  if(!tower && paint.b>.46 && paint.r>.99) return vec3(.94,.69,.32)+.64*max(0.,1.-abs(p.y-571.)*.034);
  vec3 color=paint*noise*(.53+.4*key+.16*sun+.16*max(n.y,0.));
  if(paint.r>paint.g*2.35){
    color+=paint*.15+.31*shine;
  }else if(!tower&&paint.r>.87&&paint.b<.34){
    color=mix(vec3(.37,.19,.04),vec3(.94,.63,.1),sky)*noise;
    color+=vec3(1.,.85,.44)*(.23*edge+.41*band+.68*soft+.81*window);
    color+=vec3(1.,.96,.79)*1.3*pow(max(0.,dot(n,normalize(vec3(.47,.44,.74)))),33.);
    color+=vec3(.8,.57,.17)*pow(max(0.,dot(n,normalize(vec3(-.06,.53,.85)))),19.);
    if(p.y>690.)color*=.7+.3*smoothstep(690.,750.,p.y);
  }else{
    color+=shine*vec3(.93,.93,1.)*(.13+.59*paint.r);
    if(tower)color+=vec3(.94,.94,1.)*(.11+.69*paint.r)*pow(max(0.,dot(n,normalize(vec3(.24,.47,.86)))),22.);
    if(!tower&&p.y>90.&&p.y<247.&&paint.r>.45&&paint.r<.47)color+=vec3(.23,.135,.04)*pow(max(0.,cos((p.y-125.)*.079)),3.);
    if(tower&&paint.b>.94)color=mix(color,vec3(.36,.36,.42)+.74*shine+.31*sky,.81);
  }
  float rust=smoothstep(.57,.74,.34*cloud+.36*fleck+.30*grain);
  color=mix(color,vec3(.36,.196,.12),rust*.32)*ao;
  float peak=max(color.r,max(color.g,color.b));
  if(peak>.9)color*=(.9+.1*(1.-exp(-10.*(peak-.9))))/peak;
  if(!tower && p.y>710.){
    float goldWindow=pow(max(0.,dot(n,normalize(vec3(.43,.48,.76)))),46.);
    color+=vec3(.69,.64,.59)*goldWindow;
  }
  if(tower){
    float bevel=smoothstep(.22,.57,length(fwidth(n)));
    color+=.43*bevel*(.25+.75*fleck);
    if(paint.r>paint.g*2.35)color+=paint*(.06+.15*key);
    float surge=.84+.16*sin(time*13.+p.y*.018);
    float bandGlow=exp(-abs(p.y-570.)*.008);
    float beam=pow(max(0.,cos(atan(p.x,p.z)-.4)),69.);
    color+=vec3(.055,.20,.87)*bandGlow*surge*(.2+beam+.61*shine);
    color+=vec3(.06,.17,.48)*exp(-abs(p.y-889.)*.054)*(.44+shine);
    if(p.y<280. && paint.b>.27 && paint.r<paint.g*1.6)color+=.14*shine;
  }
  return color;
}
