 // Distances on the ground plane, in the island's east / south basis.
 // The basis is fixed in the world and independent of the orbit camera.
 vec2 islandAxes(vec2 world){
  return vec2(world.x-world.y,world.x+world.y)*.70710678;
 }
 float shoreUnion(float a,float b,float radius){
  float k=max(radius-abs(a-b),0.);
  return max(a,b)+.25*k*k/radius;
 }
 float shoreClip(float a,float b,float radius){
  return -shoreUnion(-a,-b,radius);
 }
 float coastStatic(vec2 groundXZ){
  vec2 island=islandAxes(groundXZ);
  float e=island.x,s=island.y;
  // Rounded headland, shallow coves on its east face and a longer sand
  // spit to the south. Each line uses a unit normal, so breaker widths
  // stay approximately constant as the beach turns through the headland.
  float north=shoreUnion((s-1.04*e+1255.)*.693,(s-.29*e+954.)*.96,32.);
  float bluff=(.155*(s+780.)+568.-e)*.988;
  float bay=shoreClip((s-.32*e+529.)*.952,(s-1.3*e+1416.)*.61,26.);
  bay=shoreUnion(bay,(s-1.07*e+1146.)*.683,18.);
  bay=shoreClip(bay,(s-.48*e+727.)*.902,29.);
  bay=shoreUnion(bay,(s-1.96*e+1646.)*.455,21.);
  north=shoreClip(north,shoreUnion(bluff,bay,28.),40.);
  float south=shoreClip((1842.-1.05*e-s)*.69,(2733.-1.98*e-s)*.45,22.);
  south=shoreClip((1075.-.13*e-s)*.992,south,31.);
  south=shoreUnion((1947.-1.34*e-s)*.598,south,30.);
  // Shape controls for the rocky point and the dry sand spit.
  north+=spectrum[10].x*31.+spectrum[10].y*42.*(1.-smoothstep(80.,315.,abs(e-528.)));
  north+=spectrum[10].z*31.*smoothstep(418.,897.,e);
  south+=spectrum[10].w*53.;
  // Secondary low headland followed by a protected pocket.
  south+=27.*smoothstep(733.,856.,e)*(1.-smoothstep(870.,965.,e));
  south-=24.*smoothstep(583.,746.,e)*(1.-smoothstep(765.,878.,e));
  south+=17.*(1.-smoothstep(580.,724.,e));
  // The headland is indented to the west of the strand. Across the
  // island a crescent of sand has accumulated on the sheltered bar.
  north+=11.*(1.-smoothstep(16.,110.,abs(e-189.)));
  north+=13.*(1.-smoothstep(15.,91.,abs(e-512.)));
  north-=17.*(1.-smoothstep(8.,45.,abs(e-604.)));
  south+=19.*(1.-smoothstep(23.,77.,abs(e-749.)));
  // Tidal notches near the west end of the bar and the outer spit.
  north+=12.*(1.-smoothstep(22.,84.,abs(e-189.)))*(1.-smoothstep(20.,73.,abs(north)));
  north+=7.*(1.-smoothstep(19.,84.,abs(e-761.)))*(1.-smoothstep(20.,73.,abs(north)));
  south-=10.*(1.-smoothstep(39.,112.,abs(e-785.)))*(1.-smoothstep(20.,73.,abs(south)));
  float d=shoreClip(north,south,80.);
  d=shoreClip(d,1180.-e,174.);
  d=shoreClip(d,1750.-abs(s),260.);
  d=shoreClip(d,1700.+e,320.);
  if(d<255.)d+=35.*(n2(groundXZ*.0103)-.5)+15.*(n2(groundXZ*.037)-.5);
  return d;
 }
#if defined(LIVE_RENDERING) && !defined(COAST_BAKE)
 uniform sampler2D coastField;
 uniform bool coastFieldReady;
 bool hasCoastField(vec2 p){return coastFieldReady&&all(lessThan(abs(p),vec2(2997.)));}
 vec4 sampleCoast(vec2 p){return texture2D(coastField,p/6000.+.5);}
#endif
 float coastAt(vec2 groundXZ){
  float d;
#if defined(LIVE_RENDERING) && !defined(COAST_BAKE)
  if(hasCoastField(groundXZ))d=(dot(sampleCoast(groundXZ).rg,vec2(65280.,255.))-32768.)/16.;
  else d=coastStatic(groundXZ);
#else
  d=coastStatic(groundXZ);
#endif
  if(abs(d)<62.){
   vec2 axes=islandAxes(groundXZ);
   float wash=sin(.043*axes.x+.027*axes.y+time*1.07+3.*n2(groundXZ*.018));
   d+=(4.2*(n2(groundXZ*.15)-.5)+3.6*wash)*(1.-smoothstep(8.,62.,abs(d)));
  }
  return d*.70;
 }
 float coast(vec2 unused){return coastAt(wp.xz);}

 // Value and analytic gradient of a moving ripple field. Differentiating
 // the interpolation gives surface slopes without neighbouring fragments.
#ifdef LIVE_RENDERING
 uniform highp sampler2D waveCells;
#endif
 vec3 seaNoise(vec2 q){
  vec2 i=floor(q),f=fract(q);
  vec2 w=f*f*(3.-2.*f),dw=6.*f*(1.-f);
#ifdef LIVE_RENDERING
  vec4 samples=texelFetch(waveCells,ivec2(i)&255,0);
  float a=samples.x,b=samples.y,c=samples.z,d=samples.w;
#else
  float a=hash2(i),b=hash2(i+vec2(1.,0.));
  float c=hash2(i+vec2(0.,1.)),d=hash2(i+1.);
#endif
  vec2 sides=vec2(mix(a,b,w.x),mix(c,d,w.x));
  return vec3(mix(sides.x,sides.y,w.y),dw*vec2(mix(b-a,d-c,w.y),sides.y-sides.x));
 }
#ifdef LIVE_RENDERING
 // Camera-dependent sun glints and moving surf run at output resolution.
 // The three wave bands share their lattice samples across the reflection,
 // foam and normal calculations.
 vec3 water(vec2 unused,float shore,float grain){
  vec2 world=wp.xz,axis=islandAxes(world);
  float t=time,depth=-shore/.70;
  float bearing=-1.079+.23*spectrum[0].x;
  vec2 wind=vec2(cos(bearing),sin(bearing)),crossWind=vec2(-wind.y,wind.x);
  vec2 q=vec2(dot(world,wind),dot(world,crossWind))*(1.+spectrum[0].yz*vec2(.3,.4));
  float weather=n2(world*.0038);
  float north=1.-smoothstep(-458.,-89.,axis.y+.23*axis.x+105.*(weather-.5)+spectrum[11].x*225.);
  float sunShelf=1.-smoothstep(-180.,460.,axis.y+88.*(weather-.5));
  float shoal=1.-smoothstep(22.,153.+climate[3].x*59.+spectrum[11].y*66.,depth);
  vec3 swell=seaNoise(q*vec2(.015,.009)+t*vec2(.087,-.046));
  vec3 chop=seaNoise(q*vec2(.084,.028)+t*vec2(.43,.085));
  vec3 ripple=seaNoise(q*vec2(.215,.073)+t*vec2(.72,-.17));
  vec3 kx=vec3(.108,.177,.305),kz=vec3(.004,-.047,.087);
  vec3 phase=q.x*kx+q.y*kz+t*vec3(.995,1.424,1.88)
   +swell.x*vec3(6.84,-8.6,7.41)+chop.x*vec3(1.51,1.82,-2.14)+spectrum[1].xyz*3.14159;
  vec3 slope=cos(phase);
  slope=(slope+.19*(2.*slope*slope-1.))*vec3(.68,.35,.103)*(1.+spectrum[2].xyz*.52);
  vec2 gradient=vec2(dot(slope,kx),dot(slope,kz));
  gradient+=swell.yz*vec2(.066,.048)+chop.yz*vec2(.15,.077)+ripple.yz*vec2(.074,.067);
  vec3 crossK=vec3(.149,.079,.212),lateral=vec3(-.012,.025,.048);
  vec3 wave=cos(q.x*crossK+q.y*lateral+t*vec3(1.208,.88,1.44)+spectrum[4].xyz*3.14159
   +swell.x*vec3(-7.3,6.2,-4.8)+chop.x*vec3(1.54,3.,2.8));
  wave*=vec3(.40,.49,.20)*(1.+.54*spectrum[5].xyz);
  gradient+=vec2(dot(wave,crossK),dot(wave,lateral));
  gradient*=.84+.35*weather;
  gradient+=vec2(-.021,.001)*north+.038*north*(swell.x-.48);
  vec2 tilt=wind*gradient.x+crossWind*gradient.y;
  if(depth<110.){
   vec2 drift=(.5-sampleCoast(world).ba)*5.;
   float breaker=cos(.187*depth+1.34*t+2.7*chop.x);
   float sandBar=smoothstep(1.,26.,depth)*(1.-smoothstep(28.,94.,depth));
   tilt=mix(tilt,tilt*.57-.115*breaker*drift,sandBar);
  }
  vec3 n=normalize(vec3(tilt.x,1.,tilt.y));
  vec3 viewDir=normalize(cameraPosition-wp);
  vec3 lightDir=normalize(vec3(-sunlight.x,1.,-sunlight.y));
  vec3 halfDir=normalize(viewDir+lightDir);
  float alignment=max(0.,dot(n,halfDir));
  float falloff=1.-clamp(dot(n,viewDir),0.,1.);
  float f2=falloff*falloff,fresnel=f2*f2*falloff;
  float sky=.5+.5*reflect(-viewDir,n).y;
  vec3 deep=mix(vec3(.292,.352,.405),vec3(.461,.497,.524),north);
  deep+=climate[0].rgb*.037+spectrum[6].xyz*.055+spectrum[6].w*.067*(1.-north);
  vec3 shelf=mix(vec3(.251,.342,.387),vec3(.520,.657,.602),sunShelf);
  shelf+=climate[1].rgb*.043+spectrum[7].xyz*.081+spectrum[7].w*.079*(1.-sunShelf);
  vec3 rgb=mix(deep,shelf,shoal);
  rgb+=climate[0].w*.10*(1.-north)+climate[1].w*.085*(1.-sunShelf);
  rgb+=.028*shoal*sunShelf*(1.-smoothstep(-1160.,-586.,axis.y));
  rgb+=.068*(1.-sunShelf)*smoothstep(100.,235.,depth);
  rgb+=vec3(.114,.113,.11)*(swell.x-.5)+.043*(chop.x-.5)+.038*(ripple.x-.5);
  rgb+=.064*(weather-.5)+.037*(grain-.5)+(.282+spectrum[8].x*.19)*(sky-.75)+(.29+spectrum[8].y*.2)*fresnel;
  rgb-=(1.-sunShelf)*vec3(.079,.067,.072);
  rgb-=(.062*shoal*sunShelf)*vec3(1.,.76,.49);
  float focus=mix(1.09,.56,smoothstep(.22,.80,.62*swell.x+.38*chop.x));
  float width=(570.+135.*climate[2].y+308.*spectrum[8].w)*focus;
  float lateralSlope=dot(halfDir.xz-n.xz,crossWind);
  float broad=pow(alignment,71.+26.*climate[2].x+34.*spectrum[8].z);
  float glint=pow(alignment,.85*width)*exp(-.27*width*lateralSlope*lateralSlope);
  glint*=sqrt(focus)*(.55+.70*ripple.x)*(.84+.54*smoothstep(-.38,.35,wave.x+.36*wave.y));
  float direct=(.58+.42*north+.31*spectrum[9].z*(1.-north))*(.75+.48*weather)*(.86+.14*intensity.x);
  rgb+=vec3(1.,.958,.897)*direct*((.166+.018*climate[2].z+.083*spectrum[9].x)*broad+
   (1.01+.133*climate[2].w+.22*spectrum[9].y)*glint);
  if(depth<122.){
   float backwash=n2(world*.041+vec2(.08,-.13)*t);
   float foamNoise=n2(world*.192+vec2(-.37,.19)*t);
   float front=depth+(15.+10.*spectrum[1].w)*(backwash-.5)+8.*(swell.x-.5)+7.*(foamNoise-.5);
   float phase=.187*front+1.34*t+2.7*backwash;
   float foam=smoothstep(.45+.39*spectrum[2].w,1.,sin(phase))*smoothstep(4.,24.,depth)
    *(1.-smoothstep(25.,94.,depth))*smoothstep(.21,.62,backwash+.12*chop.x);
   float edge=1.-smoothstep(1.,24.+13.*climate[3].y+9.*spectrum[4].w,front);
   float lace=.49*foamNoise+.24*chop.x+.27*grain;
   float white=clamp(foam*(.55+.45*lace)+edge*smoothstep(.21,.62,lace),0.,.86);
   rgb=mix(rgb,vec3(.92,.958,.956),white);
   rgb-=sunShelf*(1.-smoothstep(24.,92.,depth))*.044*max(0.,cos(phase));
  }
  return rgb;
 }
#else
 vec3 water(vec2 unused,float shore,float grain){
  vec2 world=wp.xz;
  float bearing=-1.079+.23*spectrum[0].x;
  vec2 wind=vec2(cos(bearing),sin(bearing)),crossWind=vec2(-wind.y,wind.x);
  vec2 q=vec2(dot(world,wind),dot(world,crossWind));
  q*=1.+spectrum[0].yz*vec2(.3,.4);
  float t=time,depth=-shore/.70;
  vec2 island=islandAxes(world);
  float weather=n2(world*.0038);
  float exposure=1.-smoothstep(-458.,-89.,island.y+.23*island.x+105.*(weather-.5)+spectrum[11].x*225.);
  // Shallow water receives light reflected by the sand even where the
  // open sea is under cloud. The southern cove is sheltered by the ridge.
  float shoreSun=1.-smoothstep(-180.,460.,island.y+88.*(weather-.5));
  float shallows=1.-smoothstep(22.,153.+climate[3].x*59.+spectrum[11].y*66.,depth);
  vec3 swell=seaNoise(q*vec2(.015,.009)+t*vec2(.087,-.046));
  vec3 chop=seaNoise(q*vec2(.084,.028)+t*vec2(.43,.085));
  vec3 ripples=seaNoise(q*vec2(.215,.073)+t*vec2(.72,-.17));
  // A short swell crossing the main wind breaks up long specular bands.
  // Its phase is advected by the underlying wave trains.
  vec2 crossPhase=mat2(.082,.036,.016,.19)*island;
  crossPhase+=vec2(.58*ripples.x+.4*chop.x,1.49*chop.x+1.22*swell.x+.74*ripples.x);
  vec3 capillary=seaNoise(crossPhase+vec2(-.192,.58)*t);
  // Three dispersive wave trains. The long wave bends the shorter
  // crests and a second harmonic sharpens their sun-facing slopes.
  vec3 kx=vec3(.108,.177,.305),kz=vec3(.004,-.047,.087);
  vec3 phase=q.x*kx+q.y*kz+t*vec3(.995,1.424,1.88)
            +swell.x*vec3(6.84,-8.6,7.41)+chop.x*vec3(1.51,1.82,-2.14);
  phase+=spectrum[1].xyz*3.14159;
  vec3 slope=cos(phase);
  slope+=.19*(2.*slope*slope-1.);
  vec3 weight=slope*vec3(.68,.35,.103)*(1.+spectrum[2].xyz*.52);
  vec2 gradient=vec2(dot(weight,kx),dot(weight,kz));
  gradient+=swell.yz*vec2(.064,.048)*(1.+.67*spectrum[3].x)+chop.yz*vec2(.127,.065)*(1.+.57*spectrum[3].y)+ripples.yz*vec2(.059,.048)*(1.+.68*spectrum[3].z);
  gradient*=.84+.35*weather;
  gradient+=mat2(.020,.012,-.015,.071)*capillary.yz*(1.+spectrum[3].w*.64);
  // Crossing seas. Independent dispersion spreads the glints over
  // several unequal peaks even at grazing incidence.
  vec3 crossK=vec3(.149,.079,.212);
  vec3 lateral=vec3(-.012,.025,.048);
  vec3 wave=cos(spectrum[4].xyz*3.14159+q.x*crossK+q.y*lateral+t*vec3(1.208,.88,1.44)+
                .27*weather+swell.x*vec3(-7.3,6.2,-4.8)+chop.x*vec3(1.54,3.,2.8));
  wave*=vec3(.40,.49,.20)*(1.+.54*spectrum[5].xyz);
  gradient+=vec2(dot(wave,crossK),dot(wave,lateral));
  gradient.y*=.79+.41*spectrum[0].w;
  // A weak oblique breeze creates ripples on the slope of a long swell.
  vec2 catspaw=mat2(.33,-.07,.04,.16)*world+vec2(.73,.41)*time+1.6*chop.x;
  vec3 ruffle=realtimeRendering?capillary.xzy:seaNoise(catspaw);
  gradient+=vec2(.023,.016)*ruffle.yz*(.39+1.27*swell.x);
  gradient.x+=.028*(capillary.x-.5);
  // Soften the steep face of a crest into a longer reflective facet.
  float steep=max(0.,gradient.x);
  gradient.x*=inversesqrt(1.+7.*steep*steep);
  // Wind shear rotates the short waves on opposite faces of the longer
  // swell. In the shoal, a second family turns towards the beach.
  vec3 gust=seaNoise(vec2(.019,.011)*q+vec2(.064,-.075)*time+1.23*swell.x);
  float rake=.23*(gust.x-.5)+.111*chop.z+.085*shallows;
  gradient=mat2(cos(rake),sin(rake),-sin(rake),cos(rake))*gradient;
  vec3 spindrift=realtimeRendering?ripples.xzy:seaNoise(vec2(.185,.24)*q+.36*chop.yz+vec2(.41,.69)*time);
  gradient+=vec2(.025,.013)*spindrift.yz*(.61+.84*gust.x);
  gradient+=.012*gust.yz;
  // Short, wind-driven waves produce a broader, rougher glint on the
  // exposed side of the island than inside the southern pocket.
  gradient.y+=exposure*(.001+.049*(gust.x-.48));
  gradient.x+=exposure*(-.021+.019*spindrift.z);
  // Cross chop folds narrow specular ridges and scatters highlights
  // on the steeper face. A flow transverse to the exposed beach
  // deflects the swell as the wave train enters the shallows.
  vec3 eddy=seaNoise(mat2(.048,.019,-.045,.077)*q+vec2(.17,.33)*t+gust.x);
  float shear=.91*(1.-exposure);
  gradient+=shear*vec2(.023,.036)*eddy.yz;
  gradient+=shear*vec2(.014,.019)*ruffle.zy;
  float turn=shallows*shoreSun*(.13+.16*eddy.x);
  gradient=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*gradient;
  // Wind shear folds the transverse ripples over each passing crest.
  float slip=exposure*smoothstep(.12,.77,eddy.x+.21*chop.x);
  gradient+=vec2(.013,.029)*slip*vec2(eddy.z,eddy.y);
  vec2 tilt=wind*gradient.x+crossWind*gradient.y;
  float shoreFacing=.82;
  if(depth<186.){
   // Evaluate the local slope of the moving shoal on the ground axes,
   // using the same wave train as the displaced surface.
   vec2 drop;
#ifdef LIVE_RENDERING
   if(hasCoastField(world))drop=(.5-sampleCoast(world).ba)*5.;
   else
#endif
   {
    vec2 step0=vec2(4.,0.);
    drop=vec2(coastAt(world+step0.xy),coastAt(world+step0.yx))-shore;
    drop*=-1./(4.*.70);
   }
   shoreFacing=dot(drop*inversesqrt(max(.05,dot(drop,drop))),normalize(-sunlight));
   float breaker=cos(.187*depth+1.34*t+2.7*n2(world*.041+vec2(.08,-.13)*t));
   float sandBar=smoothstep(1.,26.,depth)*(1.-smoothstep(28.,94.,depth));
   tilt=mix(tilt,tilt*.57-.115*breaker*drop,sandBar);
  }
  vec3 n=normalize(vec3(tilt.x,1.,tilt.y));
  vec3 viewDir=normalize(cameraPosition-wp);
  vec3 lightDir=normalize(vec3(-sunlight.x,1.,-sunlight.y));
  vec3 halfDir=normalize(viewDir+lightDir);
  float alignment=max(0.,dot(n,halfDir));
  float grazing=1.-clamp(dot(n,viewDir),0.,1.);
  float fresnel=grazing*grazing*grazing*grazing*grazing;
  vec3 reflection=reflect(-viewDir,n);
  float sky=clamp(.5+.5*reflection.y,0.,1.);
  // The sheltered side of the island receives less direct sky light.
  vec3 deep=mix(vec3(.292,.352,.405),vec3(.513,.546,.581),exposure);
  vec3 shelf=mix(vec3(.251,.342,.387),vec3(.538,.672,.631),shoreSun);
  deep+=climate[0].rgb*.037+vec3(-.052,-.049,-.057)*exposure;
  deep+=spectrum[6].xyz*.055+spectrum[6].w*.067*(1.-exposure);
  shelf+=climate[1].rgb*.043+vec3(-.018,-.015,-.029)*shoreSun;
  shelf+=spectrum[7].xyz*.081+spectrum[7].w*.079*(1.-shoreSun);
  vec3 rgb=mix(deep,shelf,shallows);
  rgb+=climate[0].w*.1*(1.-exposure)+climate[1].w*.085*(1.-shoreSun);
  rgb+=.028*shallows*shoreSun*(1.-smoothstep(-1160.,-586.,island.y));
  rgb+=.068*(1.-shoreSun)*smoothstep(100.,235.,depth);
  rgb.r+=.052*shoreSun*(1.-smoothstep(5.,58.,depth));
  rgb+=vec3(.114,.113,.11)*(swell.x-.5)+.032*(chop.x-.5)+.018*(ripples.x-.5);
  rgb+=.018*(capillary.x-.5)+.016*capillary.z;
  rgb+=.064*(weather-.5)+.037*(grain-.5)+(.282+spectrum[8].x*.19)*(sky-.75)+(.29+spectrum[8].y*.2)*fresnel;
  rgb+=(.052+.067*(1.-exposure))*gradient.x;
  float broad=pow(alignment,71.+26.*climate[2].x+34.*spectrum[8].z);
  // Along-wind facets spread the reflected sun farther than transverse
  // ripples. Crossing crests interrupt the glint as the waves pass.
  float roughSea=smoothstep(.22,.80,.62*gust.x+.38*chop.x);
  float focus=mix(1.09,.56,roughSea);
  float crossSlope=dot(halfDir.xz-n.xz,crossWind);
  float width=(570.+135.*climate[2].y+308.*spectrum[8].w)*focus;
  float glint=pow(alignment,.85*width)*exp(-.27*width*crossSlope*crossSlope);
  float crossing=smoothstep(-.38,.35,wave.x+.36*wave.y);
  glint*=sqrt(focus)*(.46+.76*capillary.x)*(.84+.54*crossing);
  float direct=(.58+.42*exposure+.31*spectrum[9].z*(1.-exposure))*(.75+.48*weather+spectrum[9].w*.6*(weather-.5))*(.86+.14*intensity.x);
  rgb+=vec3(1.,.958,.897)*direct*((.166+.018*climate[2].z+.083*spectrum[9].x)*broad+(.68+.133*climate[2].w+.22*spectrum[9].y)*glint);

  float lee=1.-shoreSun;
  float spray=0.;
  rgb+=lee*(vec3(-.079,-.067,-.072)+.24*(weather-.5)+.047*(grain-.5));
  rgb+=vec3(.012,.009,.007)*shoreSun*exposure;
  rgb-=vec3(.062,.047,.021)*shoreSun*shallows;
  rgb-=vec3(.007,.005,.008)*smoothstep(100.,223.,depth);
  rgb+=vec3(.038,.033,.031)*(ruffle.x-.5);
  rgb+=vec3(.119,.106,.098)*glint*(.27+.79*ruffle.x);
  rgb+=.016*lee*capillary.z;
  rgb+=lee*vec3(.28,.281,.274)*glint;
  // Fine capillary shadows separate neighbouring glints. The sunlit
  // olive shelf gives way to colder, blue-green water offshore.
  rgb+=vec3(.018,.012,.017)*exposure;
  rgb+=exposure*(.031*(chop.x-.48)+.042*(swell.x-.48));
  rgb+=vec3(.089,.078,.073)*glint*exposure*(.73+.67*spindrift.x);
  rgb+=vec3(.058,.034,.008)*(gust.x-.5)+.034*(spindrift.x-.5);
  rgb+=vec3(.027,.005,-.037)*(glint*direct+broad*.34);
  rgb-=vec3(.053,.038,.019)*shallows*shoreSun*smoothstep(18.,65.,depth);
  if(depth<122.){
   // The breaking front travels towards decreasing depth. Foam persists
   // in its wake, then separates into lace at a different drift velocity.
   float backwash=n2(world*.041+vec2(.08,-.13)*t);
   float foamNoise=n2(world*.192+vec2(-.37,.19)*t);
   float front=depth+(15.+spectrum[1].w*10.)*(backwash-.5)+8.*(swell.x-.5)+7.*(foamNoise-.5);
   float trail=sin(.134*front+1.9*backwash+1.21*t);
   float trench=smoothstep(.43,1.,trail)*smoothstep(17.,37.,depth)*shoreSun;
   rgb-=trench*vec3(.099,.064,.053)*(1.+spectrum[5].w*.68);
   rgb+=vec3(.102,.091,.089)*smoothstep(.76,1.,-trail)*shoreSun;
   rgb+=vec3(.075,.031,.053)*shoreSun*(1.-smoothstep(17.,96.,depth));
   float curl=sin(.187*front+t*1.34+2.7*backwash);
   float shoal=1.-smoothstep(25.,94.,depth);
   float breaker=smoothstep(.45+spectrum[2].w*.39,1.,curl)*smoothstep(4.,24.,depth)*shoal;
   breaker*=smoothstep(.21,.62,backwash+.12*chop.x);
   float edge=1.-smoothstep(1.,24.+climate[3].y*13.+spectrum[4].w*9.,front);
   float lace=.49*foamNoise+.24*chop.x+.27*grain;
   // Lacy wash and a thinner rim of bubbles at the leading edge.
   // Their motion is relative to the shore and disperses between breakers.
   float welts=fb(world*.108+vec2(.17*t,-.26*t));
   float fringe=1.-smoothstep(-2.,17.,abs(front-6.)+9.*(welts-.5));
   float foam=smoothstep(.40,.81,lace+.26*edge+.23*breaker+.12*backwash);
   foam*=clamp(.65*edge+.78*breaker+.29*shoal,0.,1.);
   foam*=.14+.86*smoothstep(.17,.72,backwash+.29*(chop.x-.5));
   foam=max(foam,fringe*smoothstep(.32,.68,.38*foamNoise+.39*welts+.23*grain+.19*(backwash-.5)));
   float lines=smoothstep(.69,.97,curl)*smoothstep(.42,.81,chop.x*.26+backwash*.74);
   foam=max(foam,.77*lines*smoothstep(12.,29.,front)*shoal);
   float fizz=fb(world*.32+.52*chop.x-vec2(.25,.39)*t);
   foam=max(foam,smoothstep(.56,.85,fizz+.19*foamNoise+.2*grain)*fringe);
   vec3 white=mix(vec3(.83,.851,.863),vec3(.976,.970,.938),shoreSun);
   // Aerated crests break over the shoal, then leave a thinner wake
   // behind the advancing tide. Wind ripples split it into patches.
   float swash=.187*(depth+5.9*(welts-.5))+2.7*backwash+1.34*t;
   float laceEdge=smoothstep(.71,.994,sin(swash)+.1*(fizz-.5));
   float rolling=laceEdge*(.34+.48*fizz+.28*foamNoise)*shoal;
   rolling*=smoothstep(8.,27.,depth)*smoothstep(.13,.74,.54*swell.x+.46*eddy.x);
   float wake=smoothstep(.81,.998,cos(swash-3.91))*.38*shoal*welts;
   // Foam breaks up along the crest. Uneven windows open in the wash
   // as it spreads across the bar. Bubbles drift behind the advancing rim.
   float raft=smoothstep(.33,.68,.44*fizz+.33*welts+.23*foamNoise);
   float aeration=smoothstep(.22,.74,.36*fizz+.27*foamNoise+.26*grain+.11*chop.x);
   float pearls=shoal*(1.-smoothstep(4.,33.,abs(front-17.)))*aeration;
   rolling*=.34+.68*raft;
   foam=max(foam*(.60+.56*aeration),(rolling+wake)*(.56+.42*shoreSun));
   foam=max(foam,.71*pearls*(.64+.59*backwash));
   rgb-=vec3(.047,.031,.023)*shoreSun*shoal*smoothstep(.42,.93,-sin(swash));
   rgb=mix(rgb,white,.30*rolling);
   rgb=mix(rgb,white,foam*(.79+.1*shoreSun+.10*climate[3].z+.15*spectrum[11].z));
   float washEdge=(1.-smoothstep(3.,16.,depth))*(.63+.37*shoreSun);
   rgb=mix(rgb,white,foamNoise*.39*washEdge*(.37+1.23*raft));
   // The southern cove has a narrower break over dark wet sand.
   // Short cross-waves intersect the offshore bar at unequal intervals.
   float fine=fb(world*.191+.87*backwash+t*vec2(.15,-.11));
   float roll=max(0.,sin(.124*front+1.6*backwash+.85*t));
   float surf=1.-smoothstep(3.,21.,abs(front-12.)+14.*(welts-.5));
   surf=max(surf,roll*roll*shoal*.7);
   surf*=smoothstep(.33,.75,fine+.38*(grain-.5)+.18*(chop.x-.5)+.3*(backwash-.5));
   rgb=mix(rgb,white,lee*clamp(.24*foam+surf*.89,0.,1.));
   spray=clamp(.7*foam+.65*surf,0.,1.);
   vec3 bed=mix(vec3(.33,.30,.255),vec3(.806,.777,.69),shoreSun);
   rgb=mix(rgb,bed,(1.-smoothstep(-4.,23.,front))*(.43-.39*foam));
  }
  // Sunlight through the clear water above the northern sandbar.
  float bar=smoothstep(-1060.,-896.,island.y)*(1.-smoothstep(495.,723.,island.x));
  rgb+=vec3(.081,.059,.059)*bar*shoreSun*smoothstep(7.,54.,depth);
  rgb+=vec3(-.011,-.022,-.015)*(1.-smoothstep(-1174.,-982.,island.y))*shallows;
  rgb-=vec3(.008,.010,.009)*smoothstep(527.,869.,island.x)*exposure;
  rgb+=vec3(.009,-.006,-.003)*shallows;
  rgb+=(vec3(.013,.014,.006)+vec3(.059,.057,.063)*(eddy.x-.5))*lee;
  rgb+=climate[3].w*(swell.x-.5)*.13;
  rgb+=.146*spectrum[11].w*(chop.x-.5);
  // The headland shelters the centre of the southern cove. Brown
  // suspended sediment absorbs blue light at the edge of the shallows.
  float cove=smoothstep(710.,791.,island.x)*(1.-smoothstep(861.,947.,island.x));
  float shortWash=1.-smoothstep(1.,38.,depth);
  float barShade=1.-smoothstep(36.,109.,depth);
  float bedClear=1.-smoothstep(68.,155.,depth);
  float innerBar=smoothstep(47.,72.,depth)*(1.-smoothstep(75.,96.,depth));
  float spit=1.-smoothstep(708.,790.,island.x);
  float point=smoothstep(946.,1044.,island.x);
  float lip=(1.-smoothstep(2.,21.,depth+9.*(chop.x-.5)));
  vec3 sediment=vec3(.08,.069,.086)*barShade+vec3(.105,.118,.145)*shortWash;
  // Sunlight penetrates to the bed through the shallower water on
  // either side. The narrow, foaming leading edge remains reflective.
  rgb-=lee*(cove*sediment+vec3(.096,.126,.184)*lip*(1.-spit));
  rgb+=lee*(vec3(.046,.075,.123)*point+.014*spit)*bedClear;
  rgb+=lee*vec3(.021,.017,.024)*(1.-shortWash)*bedClear*spit;
  float wrack=1.-smoothstep(7.,25.,depth+8.*(swell.x-.5));
  float lowerShelf=smoothstep(37.,53.,depth)*(1.-smoothstep(55.,73.,depth));
  rgb-=lee*(vec3(.051,.064,.094)*wrack+vec3(.026,.029,.031)*lowerShelf);
  // Sea foam sits above the murky water and reflects the sky directly.
  float cover=smoothstep(.42,.91,spray)*lee*wrack;
  rgb+=vec3(.041,.096,.142)*cover;
  rgb+=vec3(-.024,-.017,.007)*lee*wrack;
  rgb-=shoreSun*(vec3(.036,.039,.056)*(1.-smoothstep(22.,44.,depth))
      +vec3(.018,.032,.016)*innerBar);
  rgb-=shoreSun*vec3(.014,.023,.005)*smoothstep(94.,117.,depth)*(1.-smoothstep(130.,159.,depth));
  rgb+=shoreSun*vec3(.026,.011,.029)*smoothstep(78.,93.,depth)*(1.-smoothstep(94.,123.,depth));
  // A low sun reaches the submerged sand through the northern shelf.
  // Light penetration falls on steep, oblique faces of the underwater bar.
  float bank=smoothstep(8.,42.,depth)*(1.-smoothstep(70.,184.,depth));
  float incidence=smoothstep(.22,.96,shoreFacing);
  rgb+=shoreSun*bank*mix(vec3(-.066,-.071,-.069),vec3(.029,.031,.023),incidence);
  // Sand suspended around the open point reflects light below the surface.
  // In the protected cove the longer optical path absorbs more blue.
  rgb+=vec3(.122,.116,.107)*point*(1.-smoothstep(87.,182.,depth));
  rgb-=lee*cove*vec3(.051,.049,.044)*bedClear;
  rgb+=lee*vec3(.011,.001,-.013)*barShade;
  rgb+=shoreSun*vec3(-.026,.006,.003)*shortWash;
  // Northern sandbar grades into a bed of eelgrass beneath the point.
  float meadow=smoothstep(.35,.76,.62*weather+.38*swell.x);
  rgb+=bank*shoreSun*(vec3(.027,.024,.021)*bar-vec3(.066,.060,.047)*meadow*spit*(1.-bar));
  rgb+=vec3(.020,.025,.033)*lee*point*barShade;
  rgb+=vec3(.001,.005,.002)*exposure;
  return clamp(rgb,0.,1.);
 }
#endif
