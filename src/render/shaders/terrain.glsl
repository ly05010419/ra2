 // World-space dunes, sedges and wheel ruts. The sand darkens gradually
 // on the sheltered southern shore and where the tide reaches the grass.
 vec3 surfaceSoil(vec2 point,float coastDistance,float grit,float wash,float grain,out float grassiness){
   vec2 axes=islandAxes(wp.xz);
   float sheltered=smoothstep(30.,435.,axes.y+.16*axes.x);
   float weather=fb(wp.xz*.0067+8.32);
   float shoreWidth=103.+climate[4].x*47.+sheltered*(90.+climate[4].y*64.);
   float dryBay=1.-smoothstep(.72,1.08,length((axes-vec2(357.,-596.))/vec2(362.,304.)));
   shoreWidth+=dryBay*(67.+98.*weather);
   float sandSpur=1.-smoothstep(.59,1.14,length((axes-vec2(-62.,-1125.))/vec2(151.,221.)));
   float breakwater=1.-smoothstep(.42,1.13,length((axes-vec2(280.,-561.))/vec2(148.,91.)));
   shoreWidth+=sandSpur*(162.+climate[4].z*88.)-breakwater*(49.+climate[4].w*48.);
   float clumps=fb(wp.xz*.078+1.5*wash);
   float blend=coastDistance-shoreWidth+126.*(wash-.48)+57.*(clumps-.46)+23.*(grit-.5);
   float c=smoothstep(-21.,26.,blend);
   vec2 wind=mat2(.91,.42,-.42,.91)*wp.xz;
   float ripples=fb(vec2(axes.x*.063,axes.y*.118)+2.*clumps);
   float dune=sin(.229*(axes.y-.45*axes.x)+10.*fb(axes*vec2(.032,.036))+6.*weather);
   float troughs=sin(.193*(axes.y-.21*axes.x)+7.*ripples+4.*weather);
   float detail=fb(axes*vec2(.105,.27)+.86*weather);
   float pockets=smoothstep(.714,.92,detail+.17*(clumps-.5));
   float relief=.49*dune+.23*troughs+2.31*(ripples-.5)+1.96*(detail-.5);
   float wet=(1.-smoothstep(4.,24.+45.*sheltered,coastDistance));
   vec3 sand=mix(vec3(.84,.735,.617),vec3(.776,.656,.468),sheltered);
   sand+=.092*climate[5].xyz+.113*sheltered*climate[5].w;
   sand*=.794+.27*wash+.13*grit+mix(.018,.056,sheltered)*relief+.064*(grain-.5)+.055*weather;
   sand=mix(sand,sand*vec3(.76,.80,.85),wet);
   // Scattered light from foam and a short wet tidal shelf. Wind forms
   // transverse ridges on the dry strand, nearshore sand is smoother.
   float horizon=1.-smoothstep(3.,48.,coastDistance+16.*(ripples-.5));
   sand+=vec3(-.082,-.043,.038)*(1.-sheltered);
   sand+=vec3(-.044,-.051,-.017)*sheltered;
   sand=mix(sand,vec3(.93,.88,.79),horizon*(1.-sheltered)*.88);
   float runup=1.-smoothstep(.0,12.,coastDistance+12.*(grit-.5)+6.*(grain-.5));
   sand=mix(sand,vec3(.918,.912,.876),runup*(.44+.56*clumps)*(1.-sheltered));
   sand-=vec3(.155,.14,.134)*sheltered*wet;
   sand=mix(sand,vec3(.83,.82,.77),sheltered*(1.-smoothstep(0.,8.,coastDistance))*(.4+.61*grit));
   sand*=1.+sheltered*.044*(troughs-.46)+.026*(dune-.52)-.237*pockets;
   sand=mix(sand,vec3(.424,.347,.229)*(.79+.21*grit+.18*wash),wet*sheltered*.53);
   sand+=.103*(clumps-.49)+relief*.019;
   float cove=sheltered*smoothstep(470.,780.,axes.x);
   float drenched=1.-smoothstep(0.,104.+46.*weather,coastDistance+24.*(wash-.5));
   sand-=drenched*cove*vec3(.117,.079,.081);
   sand+=cove*vec3(.012,.007,-.009)*(grain-.5);
   float hollow=fb(axes*vec2(.014,.023)+1.7*wash);
   sand+=cove*vec3(.035,.006,-.025)*smoothstep(22.,64.,coastDistance);
   sand-=cove*vec3(.155,.148,.106)*smoothstep(.61,.76,hollow+.22*(detail-.49));
   sand+=cove*vec3(.16,.105,.032)*(hollow-.44);
   // Wind and rain form narrow, scalloped ridges on the upper beach.
   float wrack=fb(axes*vec2(.043,.21)+weather*2.+wash*.92);
   float etched=sin(.231*(axes.y-.35*axes.x)+6.*weather+3.1*wrack);
   float rills=(wrack-.47)+.13*etched+.19*(grain-.5);
   sand+=cove*(vec3(.037,.035,.002)+rills*.126);
   float strand=(1.-sheltered)*smoothstep(90.,269.,axes.x)*(1.-smoothstep(-531.,-265.,axes.y))*(.41+.59*smoothstep(12.,84.,coastDistance));
   sand+=strand*(vec3(.051,.027,.049)+.073*rills);
   vec3 grass=mix(vec3(.222,.207,.118),vec3(.595,.56,.337),smoothstep(.21,.81,wash*.67+weather*.33));
   float stalk=pow(smoothstep(.33,.90,clumps),2.);
   grass*=.26+grit*.75+grain*.42+.21*n2(wp.xz*.12)+.26*stalk;
   grass+=vec3(.105,.078,.043)*stalk;
   grass=grass*(1.+.18*climate[6].xyz)+climate[6].w*(wash-.5)*.34;
   grass*=1.-.118*smoothstep(358.,530.,axes.x)*(1.-smoothstep(-133.,126.,axes.y));
   // The road cuts into the dune north of the hangar.
   float verge=1.-smoothstep(58.,127.,abs(wp.x+349.)+39.*(wash-.5)+21.*(grit-.5));
   float shoulder=verge*(1.-smoothstep(-342.,-270.,wp.z));
   c*=1.-shoulder;
   sand+=shoulder*vec3(.047,.046,.032);
   vec3 soil=mix(sand,grass,c);
   // Service lane and parallel tyre tracks north of the refinery.
   float rise=max(0.,point.x-704.);
   float lane=point.y-76.-.00011*(point.x-390.)*(point.x-390.)-.00121*rise*rise;
   float clod=fb(point*vec2(.068,.19)+.82*grit);
   float track=1.-smoothstep(10.,18.,abs(lane)+14.*(clod-.5)+21.*(wash-.5));
   track*=1.-smoothstep(918.,968.,point.x);
   float wheel=abs(lane+sin(.032*point.x)*1.32+3.*(clod-.5));
   float rut=1.-smoothstep(1.4,5.7,abs(wheel-7.5));
   track*=1.-.44*(1.-smoothstep(.75,6.4,wheel))*smoothstep(.22,.62,clod);
   vec3 laterite=vec3(.665,.51,.39)*(.51+.42*wash+.38*grit+.15*grain+.24*clod);
   float tread=.035*smoothstep(.17,.95,cos(point.x*.86+2.7*lane+wash));
   soil=mix(soil,laterite*(1.-rut*(.3+tread+.26*(clod-.5))),track);
   grassiness=c*(1.-track);
   return soil;
 }
 float washout(vec2 loc,vec2 origin,vec2 radius,float turbulence){
   float d=length((loc-origin)/radius);
   return 1.-smoothstep(.73,1.11,d+turbulence);
 }
 // Mineral aggregate exposed through the asphalt, wet at the bottom of
 // the depressions. These basins match the ring of displaced gravel.
 float roadWear(vec2 p,float grit,float grain){
   float worn=.85*(grit-.5)+.37*(grain-.5)+.46*(fb(wp.xz*.121)-.5);
   float pothole=washout(p,vec2(865.,325.),vec2(41.,16.),worn);
   pothole=max(pothole,washout(p,vec2(846.,336.),vec2(27.,9.),worn));
   pothole=max(pothole,washout(p,vec2(864.,349.),vec2(12.,8.),worn));
   pothole=max(pothole,washout(p,vec2(512.,473.),vec2(24.,11.),worn));
   pothole=max(pothole,washout(p,vec2(448.,515.),vec2(16.,8.),worn));
   pothole=max(pothole,washout(p,vec2(401.,538.),vec2(13.,5.),worn));
   pothole=max(pothole,washout(p,vec2(1137.,121.),vec2(19.,7.),worn));
   pothole=max(pothole,washout(p,vec2(1178.,147.),vec2(32.,12.),worn));
   return max(pothole,washout(p,vec2(753.,381.),vec2(12.,5.),worn));
 }
