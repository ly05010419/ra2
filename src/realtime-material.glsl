 vec3 realtimeMaterial(vec3 n,vec3 eye,float grain,float grit,float wash){
  float height=wp.y;
  bool broadLeaf=sheetID==-1.;
  bool plant=finish==0.&&paint.g>paint.b*1.27&&paint.g>paint.r*.96;
  bool alloy=finish>.5&&finish<5.5;
  vec3 L=normalize(vec3(-sunlight.x,1.,-sunlight.y));
  float sun=filteredSun(wp,n,broadLeaf?1.9:0.);
  if(drawUnitShadows&&sun>.01)sun=min(sun,movingShadow(wp,n));
  float ambient=ao(wp,n);
  float sky=max(0.,n.y),diffuse=max(0.,dot(n,L));
  float face=clamp(dot(n,eye),0.,1.);
  float grazing=1.-face;
  float fresnel=grazing*grazing*grazing*grazing;
  vec3 albedo=paint;
  float scatter=0.;
  if(plant){
   int layer=height<26.?8:12;
   vec4 leaf0=climate[layer],leaf1=climate[layer+1],leaf2=climate[layer+2];
   float thin=smoothstep(.21,.51,paint.g);
   float transmission=smoothstep(.26,.82,-dot(n,L));
   scatter=.19+.25*thin+.29*transmission+.13*leaf1.x+.16*leaf1.y*thin+.18*leaf1.z*transmission;
   ambient=mix(ambient,.76,.34+.21*leaf1.w);
   float markings=grit-.5;
   if(broadLeaf)markings=n2(localStation.xz*vec2(6.,17.))-.5;
   albedo*=(vec3(1.)+.18*leaf0.rgb)*(1.03+markings*(broadLeaf?.17:.93));
   albedo*=1.+.16*leaf2.z*(1.-sun)+.17*leaf2.w*sun;
  }else{
   if(finish==1.)albedo*=vec3(.76,.755,.745);
   if(finish==2.)albedo=albedo*1.03+vec3(.054,.077,.102);
   if(finish==3.)albedo=albedo*.87+vec3(.033,.043,.063);
   if(finish==4.)albedo=albedo*.84+.035;
   if(finish==5.)albedo*=vec3(1.05,1.12,1.16);
   if(finish==6.)albedo=vec3(.728,.703,.667);
   albedo*=.74+.30*wash+.20*grit+.08*(grain-.5);
  }
  vec3 irradiance=vec3(.207,.23,.269)*(.62+.52*sky)*ambient+vec3(.079,.067,.057)*ambient;
  irradiance*=intensity.y*(vec3(1.)+.165*climate[28].xyz);
  irradiance+=(vec3(1.67,1.47,1.19)+.2*climate[29].xyz)*intensity.x*sun*(diffuse+scatter)*(.63+.37*ambient);
  vec3 rgb=albedo*sqrt(irradiance);
  if(plant){
   float blade=smoothstep(.22,.62,paint.g);
   vec4 leaf=climate[height<26.?11:15];
   rgb+=vec3(.073,.075,.062)*sun*blade;
   rgb+=(vec3(.099,.087,.061)+.053*leaf.rgb)*(.23+.77*ambient);
   rgb+=vec3(.21,.198,.16)*blade*sun*(.13+.87*fresnel)*(1.+.58*leaf.w);
   float tips=smoothstep(47.,109.,height);
   rgb*=1.-tips*vec3(.19,.168,.13);
   rgb+=sun*tips*pow(max(0.,dot(n,normalize(eye+L))),8.)*vec3(.30,.34,.23);
  }else if(alloy){
   float polished=smoothstep(.32,.86,paint.b);
   vec3 reflected=reflect(-eye,n);
   float horizon=1.-smoothstep(0.,.48,abs(reflected.y-.16));
   float reflection=smoothstep(-.2,.65,reflected.y);
   vec3 skyColor=mix(vec3(.18,.15,.13),vec3(.64,.81,1.),reflection);
   rgb+=skyColor*ambient*(.055+.065*polished+.13*fresnel);
   rgb+=vec3(.014,.019,.027)*horizon*polished*ambient;
   float satin=pow(max(0.,dot(n,normalize(eye+L))),mix(19.,48.,polished));
   rgb+=vec3(1.,.945,.84)*satin*sun*(.20+.22*polished);
   vec2 station=wp.xz+height*vec2(.693,1.22);
   float brushing=fb(station*vec2(.27,.052));
   rgb+=polished*(.055*(brushing-.5)+.028*(grain-.5));
   rgb+=vec3(.065,.057,.043)*ambient*(1.-sky)*(1.-polished);
   if(poseId>=52.&&poseId<=54.)rgb-=vec3(.058,.065,.076)*polished*smoothstep(.15,.83,sky);
  }else{
   rgb+=.048*fresnel*ambient*vec3(.62,.85,1.);
  }
  vec4 pigment=texelFetch(samples,ivec2(0,int(paintID)),0);
  rgb*=vec3(1.)+pigment.rgb+grade*vec3(.025,.025,.024);
  rgb+=sqrt(.33+.67*ambient)*(pigment.w+grade*.0045);
  if(sheetID>.5)rgb+=panelFinish(n,eye,L,ambient,sun,int(sheetID));
  if((poseId==48.||poseId==50.)&&height>62.){
   vec2 receiver=poseId==48.?vec2(503.,744.):vec2(790.,919.);
   vec2 foot=receiver-vec2(1024.,576.);
   vec3 core=vec3((foot.x+2.*foot.y)*.70710678,86.,(2.*foot.y-foot.x)*.70710678);
   vec3 toCore=core-wp;
   float distance=length(toCore);
   float wrapped=clamp(.42+.75*dot(n,toCore/max(distance,.01)),0.,1.);
   float voltage=.93+.055*sin(time*4.)+.015*sin(time*9.5);
   rgb+=vec3(.82,.354,.112)*exp(-distance*.051)*(.68+.7*wrapped)*voltage;
   rgb+=vec3(.212,.107,.041)*smoothstep(11.,17.,distance)
    *(1.-smoothstep(24.,30.,distance))*(.64+.35*wrapped)*voltage;
  }
  float mist=clamp(.027+.024*climate[28].w+(430.-height)*(.000114+.000085*climate[29].w),.005,.13);
  rgb=mix(rgb,vec3(1.,.86,.68)+climate[30].rgb*.18,mist);
  rgb=mix(vec3(dot(rgb,vec3(.24,.62,.14))),rgb,.89+.1*climate[30].w);
  return rgb+vec3(.018,.012,.008);
 }
