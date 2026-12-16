 uniform highp sampler3D yardVolume;
 uniform mat4 yardFrame;
 float yardCover(vec3 q, vec3 n, float span){
   vec3 uvw=(q+n*span+vec3(192.,12.,176.))/vec3(384.,256.,352.);
   return textureLod(yardVolume,uvw,log2(span*.5)).r;
 }
 vec3 yardBricks(vec3 p,vec3 n,float light,float ao,float grain){
   float row=p.y/4.15;
   float u=(abs(n.x)>.7?p.z:p.x)/8.45+.5*mod(floor(row),2.);
   if(abs(n.y)>.8)row=p.z/4.15;
   vec2 v=vec2(u,row),f=fract(v);
   float rand=n2(floor(v)*17.1);
   vec2 dist=min(f,1.-f)*vec2(8.45,4.15);
   float joint=min(dist.x,dist.y);
   vec3 tint=vec3(.78,.422,.299)*(.76+.41*rand+.32*(grain-.5)+.28*(fb(v*3.)-.5));
   tint+=vec3(.26,.205,.168)*(1.-smoothstep(.15,.43,min(f.x*8.45,(1.-f.y)*4.15)));
   return mix(vec3(.37,.292,.249),tint,smoothstep(.06,.3,joint))*light*ao;
 }
 // Trace the upper softbox through the same local occupancy used for ambient light.
 float yardShadow(vec3 p,vec3 n,vec3 dir){
   float vis=1.;
   for(int i=0;i<9;i++){
     float dist=3.5*pow(1.48,float(i));
     vec3 uvw=(p+1.65*n+dist*dir+vec3(192.,12.,176.))/vec3(384.,256.,352.);
     float hit=textureLod(yardVolume,uvw,max(0.,log2(dist*.115))).r;
     vis*=1.-min(.94,hit*1.35);
   }
   return vis;
 }
 vec3 yardSurface(vec3 n,vec3 eye,float sun,float ambient,float grain){
   vec3 q=(yardFrame*vec4(wp,1.)).xyz;
   vec3 N=normalize(mat3(yardFrame)*n),V=normalize(mat3(yardFrame)*eye);

   vec2 st=q.xz+q.y*vec2(.52,1.24);
   float cloud=fb(st*.14),dust=fb(st*.77),grit=fb(st*2.7);
   vec3 lamp=normalize(vec3(-.69,.84,.29));
   float cover=.6*yardCover(q,N,2.7)+.77*yardCover(q,N,6.)+yardCover(q,N,15.);
   float visibility=yardShadow(q,N,lamp);
   float ao=(1.-.67*min(1.,cover))*(.77+.23*ambient)*(.77+.23*visibility);
   float lit=(.44+.56*visibility);
   float key=.42+.6*lit*max(0.,dot(N,lamp))+.22*sun+.14*max(0.,N.y);
   if(abs(paint.r-.70)<.003&&paint.g<.4)return yardBricks(q,N,key,ao,grain);
   float flecks=.27*(cloud-.5)+.22*(dust-.5)+.22*(grit-.5)+.19*(grain-.5);
   if(paint.r>.70 && paint.r<.8 && paint.g>.36 && paint.g<.49 && paint.b<.36){
     return (paint*(1.+flecks)+.19*max(0.,N.y))*key*ao;
   }
   if(q.y<6.65&&paint.b>.32){
     float m=fb(st*.22+cloud);
     float stain=smoothstep(.46,.79,.78*m+.22*dust);
     return paint*key*ao*(.98+flecks*1.12-.28*stain);
   }
   vec3 H=normalize(N+vec3(grit-.5,dust-.5,grain-.5)*.11);
   vec3 r=reflect(-V,H);
   float edge=pow(1.-clamp(dot(N,V),0.,1.),3.);
   float bevel=smoothstep(.16,.68,length(fwidth(N)));
   float h=atan(r.x,r.z);
   float strip=pow(max(0.,cos(h+.46)),26.)+.6*pow(max(0.,cos(h-1.31)),20.);
   float shine=pow(max(0.,dot(H,normalize(vec3(-.84,.5,.21)))),28.);
   float soft=pow(max(0.,dot(H,normalize(vec3(-.49,.62,.56)))),14.);
   float sky=smoothstep(-.22,.72,r.y);
   float glint=pow(max(0.,dot(H,normalize(vec3(-.48,.76,.44)))),140.);
   float spec=.15*sky+.34*strip+.57*shine+.22*edge+.24*soft+.53*glint;
   bool red=paint.r>paint.g*2.;
   bool gold=paint.r>.87&&paint.g>.61&&paint.b<.3;
   bool safetyMark=q.y<8. || (q.y<35. && q.x>22.);
   vec3 color=paint*key*(1.+flecks);
   float rust=smoothstep(.59,.76,.36*cloud+.29*dust+.19*grain+.16*grit);
   float chip=bevel*smoothstep(.28,.65,.32*dust+.4*grain+.28*cloud);
   float metal=smoothstep(.08,.43,paint.r);
   if(red){
     color+=paint*.14;
     if(q.y>76.)color+=.085*pow(max(0.,dot(N,normalize(vec3(-.69,.2,.62)))),44.);
     color+=vec3(1.,.96,.89)*(.22*spec+.23*glint);
     color=mix(color,vec3(.88,.81,.76),chip*.72);
   }else if(gold){
     color=mix(vec3(.32,.147,.014),vec3(.88,.54,.078),sky)*(1.+flecks);
     color+=vec3(1.,.78,.27)*(.72*strip+.23*edge+.78*soft+.36*shine);
     color+=vec3(1.,.92,.74)*(1.12*glint+1.24*shine);
     if(paint.r>.975){
       color=paint*(.46+.47*sky+.35*shine+.19*key+flecks)+vec3(1.,.97,.78)*(.75*shine+.27*strip+.21*glint);
     }
     if(safetyMark)color=paint*(1.09+flecks);
   }else{
     color+=vec3(.97,.95,1.)*spec*(.065+.86*metal);
   }
   if(red && q.z>49.){
     float rub=smoothstep(.6,.81,grit*.35+cloud*.31+grain*.34);
     color=mix(color,vec3(.69,.61,.52),rub*(.19+.45*bevel));
   }
   float scratch=smoothstep(.72,.93,n2(st*vec2(.34,8.))+grit*.13);
   color+=vec3(.095,.087,.078)*scratch*metal;
   color=mix(color,vec3(.32,.17,.1)*key,.72*rust);
   color+=vec3(1.,.96,.89)*(.13*bevel+.39*chip)*(.27+.67*metal);
   color*=ao*(.85+.15*sun);
   if(!red && !gold && paint.r>.8)color*=.76+.15*key;
   if(gold && q.y>89.)color*=.7+.3*smoothstep(89.,102.,q.y);
   return color;
 }
