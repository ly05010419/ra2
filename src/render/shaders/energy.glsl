uniform mat4 reactorFrame,nuclearFrame,orbFrame;
float powerCover(vec3 p,vec3 n,float radius,bool orb){
  vec2 field=textureLod(monumentVolume,(p+n*radius+vec3(63.,6.,63.)*11.)/(vec3(126.,192.,126.)*11.),log2(radius/11.)).ba;
  return orb?field.y:field.x;
}
vec3 plasma(vec3 p,vec3 n,vec3 v){
  vec3 r=reflect(-v,n);
  float facing=clamp(dot(n,v),0.,1.);
  // Include the depth axis in the turbulence, even at grazing angles.
  vec2 uv=vec2(dot(p,vec3(.67,.27,-.7)),p.y+.08*p.x-.02*p.z);
  float depth=dot(p,vec3(.71,.03,.69));
  float pulse=time*.43;
  uv+=vec2(.07*sin(8.*p.y+2.*p.x+pulse),.16*uv.x*uv.x);
  vec2 warp=vec2(fb(uv*2.7+pulse),fb(uv*3.2-pulse));
  warp+=.42*vec2(fb(vec2(depth,p.y)*4.+pulse),fb(p.xz*4.3-pulse));
  float cloud=fb(uv*3.+warp*2.+vec2(.5,pulse));
  float ridge=fb(uv*5.+vec2(depth*1.8,p.x)+warp+cloud*2.-pulse);
  float thread=pow(max(0.,1.-abs(ridge-.52)*4.),6.);
  float belt=exp(-6.*pow(abs(p.y-.55-.12*sin(uv.x*4.+pulse)),2.));
  float glow=smoothstep(.13,.82,cloud)*belt;
  float edge=pow(1.-facing,2.);
  vec3 color=mix(vec3(.016,.03,.87),vec3(.02,.81,1.),smoothstep(.21,.89,-p.y));
  color+=vec3(.55,.66,.79)*(glow*(.93+1.58*thread)+.58*edge);
  color+=vec3(.59,.62,.9)*pow(max(0.,dot(r,normalize(vec3(.79,.59,.08)))),6.);
  color+=vec3(.92,.97,1.)*pow(max(0.,dot(r,normalize(vec3(.73,.63,.1)))),54.);
  color+=.76*smoothstep(.88,.96,r.y)*smoothstep(.23,.27,abs(r.z));
  return color;
}
vec3 masonry(vec3 p,vec3 n,float sun,float ao,float grain){
  vec2 q=p.xz;
  float courses=40.;
  if(q.y< -316.)q-=vec2(-16.,-531.);
  else if(q.y>82.&&abs(q.x)>203.&&length(vec2(abs(q.x)-400.,q.y-286.))<205.)q-=vec2(sign(q.x)*400.,286.);
  else if(q.y>256.){q-=vec2(0.,355.);courses=18.;}
  else if(abs(q.x)>232.){q-=vec2(sign(q.x)*328.,0.);courses=20.;}
  float row=p.y/20.5;
  float x=atan(q.x,q.y)*courses/6.2831853+.5*mod(floor(row),2.);
  vec2 uv=fract(vec2(x,row));
  vec2 join=abs(uv-.5);
  float joint=smoothstep(.429,.492,max(join.x,join.y));
  float rand=n2(floor(vec2(x,row))*7.39);
  float dust=fb(vec2(x,row)*3.);
  vec3 tint=vec3(.87,.452,.319)*(.84+.27*rand+.38*(grain-.5)+.37*(dust-.5));
  tint=mix(tint,vec3(.4,.292,.23),joint);
  tint+=vec3(.24,.205,.178)*smoothstep(.36,.45,max(.5-uv.x,uv.y-.5))*(1.-joint);
  float front=max(0.,dot(n,normalize(vec3(-.72,.47,.74))));
  float inner=step(dot(q,n.xz),0.);
  float light=.35+.26*sun+.69*front;
  light*=.84+.16*smoothstep(134.,228.,p.y)*(1.-smoothstep(364.,418.,p.y));
  if(length(q)>165.&&p.y<167.)light*=.78;
  if(inner>.5)light=(.62+.65*max(n.x,0.)+.31*sun)*smoothstep(215.,421.,p.y);
  return tint*light*(.67+.33*ao);
}
vec3 powerSurface(mat4 frame,vec3 normal,vec3 eye,float sun,float ambient,float grain){
  vec3 p=(frame*vec4(wp,1.)).xyz;
  vec3 n=normalize(mat3(frame)*normal);
  vec3 v=normalize(mat3(frame)*eye);
  bool orb=poseId==66.;
  bool reactor=poseId==48.;
  vec3 r=reflect(-v,n);
  if(orb&&paint.b>.99&&paint.r<.05)return plasma((p-vec3(0.,390.,12.))/210.,n,v);
  if(orb&&paint.b>.95&&paint.r<.1)return vec3(.08,.26,1.);
  if(poseId==50.&&abs(paint.r-.671)<.003)return masonry(p,n,sun,ambient,grain);
  if(poseId==50.&&paint.r>.98&&paint.g<.12)return vec3(1.,.026,.018)+pow(max(0.,r.y),17.);
  if(reactor&&paint.r>.99&&paint.g>.42)return paint+.14+.12*sin(time*2.+p.y);
  float cover=0.;
  if(orb||reactor)cover=.7*powerCover(p,n,15.,orb)+.74*powerCover(p,n,30.,orb)+.89*powerCover(p,n,62.,orb);
  float ao=(.67+.33*ambient)*(1.-.7*min(1.,cover));
  vec2 st=p.xz+vec2(.74,1.3)*p.y;
  float m=fb(st*.085),dust=fb(st*.38);
  float stain=fb(st*.047+dust);
  float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
  float up=max(0.,n.y);
  vec3 key=normalize(vec3(-.16,.94,.46));
  float light=max(0.,dot(key,n));
  float glint=max(0.,dot(r,key));
  float shine=pow(glint,21.)+.82*pow(glint,157.);
  float band=atan(r.x,r.z);
  float strip=pow(max(0.,cos(band+1.23)),25.)+.71*pow(max(0.,cos(band-1.42)),23.);
  float sky=smoothstep(-.35,.72,r.y);
  float noise=.99+.22*(m-.5)+.12*(grain-.5)+.09*(dust-.5);
  float corrosion=smoothstep(.57,.74,.5*stain+.31*m+.19*dust);
  bool enamel=paint.r>paint.g*2.2||paint.g>paint.r*1.6;
  float softbox=pow(max(0.,dot(r,normalize(vec3(.15,.83,.54)))),16.);
  float spec=.16*sky+.42*strip+.67*shine+.22*edge+.48*softbox;
  vec3 color=paint*noise*(.4+.39*light+.21*sun+.13*up);
  color+=vec3(.95,.94,1.)*spec*(enamel?.26:smoothstep(.09,.47,paint.r));
  if(enamel)color+=paint*.19;
  if(!enamel)color+=.085*max(0.,dot(n,normalize(vec3(.94,.33,-.1))))*noise;
  if(poseId==50.){
    float shade=1.-.4*smoothstep(165.,194.,length(p.xz))*smoothstep(100.,180.,p.y)*(1.-smoothstep(185.,260.,p.y));
    color*=shade;
    if(p.y<116.)color*=.7+.3*smoothstep(0.,60.,p.y);
  }
  color=mix(color,vec3(.33,.178,.098)*(.66+light),corrosion*.71);
  color+=.16*smoothstep(.62,.81,dust);
  color*=ao*(.9+.1*sun);
  if(reactor){
    float d=length(p-vec3(48.,213.,26.));
    color+=vec3(1.,.53,.042)*(1.22+.05*sin(time*3.))*exp(-max(0.,d-75.)*.016);
    if(p.y>218.&&p.y<480.&&length(p.xz-vec2(48.,26.))<94.)color*=.7;
  }
  if(orb){
    float d=length(p-vec3(0.,390.,12.));
    color+=vec3(.012,.042,.47)*exp(-max(0.,d-208.)*.012)*(.85+.13*cos(time*3.));
    color+=vec3(.05,.21,1.)*exp(-.009*length(vec3(abs(p.x)-156.,p.y-152.,p.z-224.)));
  }
  float peak=max(color.r,max(color.g,color.b));
  if(peak>.9)color*=(.9+.1*(1.-exp(-10.*(peak-.9))))/peak;
  return color;
}
