 uniform highp sampler3D yardVolume;
 uniform mat4 yardFrame;
 float yardCover(vec3 q, vec3 n, float span){
   vec3 uvw=(q+n*span+vec3(192.,12.,176.))/vec3(384.,256.,352.);
   return textureLod(yardVolume,uvw,log2(span*.5)).r;
 }
 vec3 yardSurface(vec3 n, vec3 eye, vec3 light, float sun, float ambient, float grain){
   vec3 q=(yardFrame*vec4(wp,1.)).xyz;
   vec3 normal=normalize(mat3(yardFrame)*n);
   float tight=yardCover(q,normal,4.);
   float open=yardCover(q,normal,9.);
   float broad=yardCover(q,normal,22.);
   float shelter=clamp(.65*tight+.85*open+1.05*broad,0.,1.);
   float ao=(1.-.72*shelter)*(.74+.26*ambient);
   vec2 st=q.xz+q.y*vec2(.52,1.24);
   float cloud=fb(st*.065);
   float dust=fb(st*.65);
   float chips=n2(st*1.14);
   float height=q.y;
   float up=max(0.,n.y);
   vec3 view=reflect(-eye,n);
   float fres=pow(1.-clamp(dot(n,eye),0.,1.),3.);
   float key=max(0.,dot(n,light));
   float direct=sun*key;
   float rim=max(dot(n,normalize(vec3(-.84,.48,.22))),0.);
   float glint=max(dot(n,normalize(eye+light)),0.);
   vec3 tint=paint;
   bool concrete=height<6.12 && paint.b>.35;
   bool stone=paint.r>.68 && paint.g>.59 && paint.b>.49 && paint.r>paint.b+.075;
   bool gold=height>87. && q.z< -56. && q.x>78. && paint.r>.84 && paint.g>.63 && paint.b<.5;
   bool red=paint.r>paint.g*1.85;
   bool yellow=paint.r>.60 && paint.g>.51 && paint.b<.36;
   bool stamp=paint.r>1.;
   float grit=grain-.5;
   float weather=cloud-.5;
   float vertical=fb(vec2((q.x-q.z)*.58,q.y*.039)+vec2(.01*q.y,.3*dust));
   float runoff=smoothstep(.55,.78,vertical+.16*weather)*(1.-up);
   vec3 skylight=vec3(.36,.405,.51)*(.77+.42*up+.21*rim);
   vec3 bounce=vec3(.115,.087,.07)*(1.-up);
   vec3 shade=(skylight+bounce)*ao;
   vec3 beam=vec3(1.11,1.048,.91)*sqrt(direct)*(.97-.13*shelter);
   vec3 lit=sqrt(shade*shade+beam*beam);
   vec3 result;
   if(stone||concrete){
     float blotches=fb(st*.21+cloud);
     float stain=smoothstep(.44,.8,.56*blotches+.34*cloud+.1*chips);
     float edgeDirt=1.-smoothstep(5.,29.,height);
     if(concrete){
       vec2 grid=abs(mod(q.xz,vec2(42.,44.))-vec2(21.,22.));
       float seam=min(21.-grid.x,grid.y);
       tint+=vec3(.116,.095,.063);
       tint*=.99+.17*weather+.13*(blotches-.5)+.086*grit-.13*stain;
       tint*=1.-.16*(1.-smoothstep(.15,1.9,seam+.63*weather));
       // Brake dust and tyre contact on the two paths leading into the bay.
       float tracks=abs(abs(q.x+52.)-27.);
       float rubber=(1.-smoothstep(2.,8.,tracks+weather*5.))*smoothstep(44.,54.,q.z);
       tint*=1.-rubber*(.06+.21*stain+.09*grit);
       tint*=1.-.2*exp(-abs(q.z-54.)*.12)*(1.-smoothstep(40.,70.,abs(q.x+52.)));
     }else{
       tint*=1.055+.29*weather+.19*(blotches-.5)+.065*grit;
       tint*=1.-.23*runoff-.13*edgeDirt-.14*stain;
       tint-=vec3(.016,.052,.10)*stain;
     }
     result=tint*lit;
     result*=1.-.12*shelter;
   }else{
     float sky=smoothstep(.02,.37,view.y);
     float band=exp(-abs(view.y-.26)*9.);
     float warm=smoothstep(-.8,-.25,view.y)*(1.-smoothstep(-.25,.04,view.y));
     float streak=fb(st*vec2(.073,1.37));
     float flake=smoothstep(.69,.87,.61*chips+.39*cloud+.13*runoff);
     tint*=1.+.11*weather+.075*(dust-.5)+.038*grit-.19*runoff;
     if(red||yellow){
       tint=mix(tint,vec3(.34,.28,.24),.83*flake);
       if(red)tint*=vec3(.97,.92,.78);
       if(stamp)tint=vec3(1.,.235,.17)*(.95+.22*weather-.64*flake);
     }
     float steel=red||yellow ? .26 : .92;
     float spec=pow(glint,96.)*.47+pow(glint,420.)*.63;
     vec3 env=vec3(.085,.136,.208)*sky+vec3(.215,.234,.27)*band+vec3(.106,.079,.055)*warm;
     env+=vec3(.072,.103,.155)*rim;
     env*=.85+.30*streak;
     result=tint*lit*(1.-.22*steel);
     result+=ao*(env*steel+vec3(.195,.22,.265)*fres)*(.33+.67*sun);
     result+=vec3(1.,.97,.91)*spec*sun*(.23+steel);
     if(gold){
       // Raised copper ribs reflect long strips of sky. The lower bowl
       // picks up the dark machinery directly under the gold leaf.
       float heading=atan(normal.x,normal.z);
       float window=pow(.5+.5*cos(heading*5.-.8),3.);
       float exposure=.48+.36*sun+.34*key+.11*weather;
       float horizon=smoothstep(-.72,.47,view.y);
       vec3 bronze=mix(vec3(.41,.254,.095),vec3(.89,.81,.55),horizon);
       float lobe=pow(max(0.,dot(view,normalize(vec3(.4,.6,-.36)))),4.);
       result=bronze*exposure*ao;
       result+=vec3(1.,.946,.76)*(.34*window+.64*lobe+spec+.16*band)*(.24+.76*horizon)*ao;
       result*=1.-.20*smoothstep(.55,.93,up);
     }
     if(stamp)result=mix(result,tint,.57);
     if(red && !stamp)result+=vec3(.064,.021,.011)*max(0.,dot(normal,vec3(-.84,.5,.16)))*ao;
     if(yellow && height<7.) result*=vec3(1.09,1.08,.97);
   }
   result+=vec3(.012,.012,.019)+(.022+.026*up)*grit;
   float peak=max(result.r,max(result.g,result.b));
   if(peak>.82)result*=(.82+.18*(1.-exp(-5.55*(peak-.82))))/peak;
   return result;
 }
 vec3 forecourt(vec3 n,float sun,float ambient,float grain){
   vec3 q=(yardFrame*vec4(wp,1.)).xyz;
   vec2 st=q.xz;
   float coarse=fb(st*.025);
   float chip=fb(st*.48);
   float roadMix=fb(st*.008+coarse*.82+chip*.09);
   float edge=max(abs(st.x)-167.,abs(st.y)-154.);
   float inset=1.-smoothstep(10.,82.,edge+86.*(coarse-.5));
   float grit=grain-.5;
   float boundary=roadMix-.49+.147*(chip-.5);
   float asphalt=smoothstep(.002,.016,boundary)*(1.-inset);
   vec3 surface=mix(vec3(.71,.64,.56),vec3(.39,.36,.33),asphalt);
   surface-=.083*(1.-smoothstep(.0,.017,abs(boundary)))*(1.-inset);
   surface+=.20*(coarse-.5)+.22*(chip-.5)+.085*grit;
   float crack=fissure(st*.015+vec2(fb(st*.14),coarse)*.132);
   surface*=1.-crack*(.36+.2*grit)*smoothstep(.37,.59,coarse);
   surface-=.25*exp(-abs(edge)*.14);
   float lane=abs(abs(st.y+331.)-15.);
   surface*=1.-(.05+.09*chip)*(1.-smoothstep(1.,9.,lane))*smoothstep(-230.,-50.,st.x);
   vec3 light=mix(vec3(.36,.44,.55),vec3(1.09,1.055,1.),sun)*(.5+.5*ambient);
   return surface*light*(.8+.2*max(n.y,0.));
 }
