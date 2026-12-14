 // Subsidence at the end of the causeway opens transverse cracks.
 // All runs are measured in the transverse and longitudinal road axes.
 float faultDistance(vec2 p,vec2 a,vec2 b){
  vec2 d=b-a;
  return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
 }
 float roadFault(vec2 q,float grit){
  vec2 p=q+vec2(fb(q*.107),fb(q*.13+14.2))*4.4-2.2+1.9*(grit-.5);
  float d=faultDistance(p,vec2(664.,-422.),vec2(697.,-428.));
  d=min(d,faultDistance(p,vec2(697.,-428.),vec2(718.,-454.)));
  d=min(d,faultDistance(p,vec2(697.,-428.),vec2(705.,-382.)));
  d=min(d,faultDistance(p,vec2(705.,-382.),vec2(717.,-341.)));
  d=min(d,faultDistance(p,vec2(717.,-341.),vec2(736.,-329.)));
  d=min(d,faultDistance(p,vec2(736.,-329.),vec2(743.,-300.)));
  d=min(d,faultDistance(p,vec2(706.,-392.),vec2(672.,-399.)));
  d=min(d,faultDistance(p,vec2(715.,-420.),vec2(697.,-428.)));
  d=min(d,faultDistance(p,vec2(715.,-420.),vec2(763.,-438.)));
  d=min(d,faultDistance(p,vec2(763.,-438.),vec2(796.,-451.)));
  d=min(d,faultDistance(p,vec2(743.,-437.),vec2(762.,-380.))+.24);
  d=min(d,faultDistance(p,vec2(762.,-380.),vec2(783.,-357.))+.36);
  d=min(d,faultDistance(p,vec2(736.,-329.),vec2(793.,-342.))+.17);
  d=min(d,faultDistance(p,vec2(793.,-342.),vec2(818.,-337.)));
  d=min(d,faultDistance(p,vec2(793.,-342.),vec2(797.,-368.))+.21);
  return (1.-smoothstep(.18,1.02,d))+.17*(1.-smoothstep(.48,2.17,d));
 }
 // Abrasion at slab edges, thin layers of cement laitance and oil tracked
 // out of the garages. Distances below are measured on the ground.
 vec3 yardWear(vec3 base,float grain,float grit,float wash,float ambient,float direct){
  vec2 q=wp.xz*.70710678+vec2(1088.,64.);
  bool road=poseId==94.;
  bool crossing=poseId==0.&&q.x>663.&&q.x<814.&&q.y>25.&&q.y<84.;
  bool west=poseId==90.;
  float dust=fb(.078*wp.xz+3.1*grit);
  float coarse=fb(.036*wp.xz+.86*dust);
  float lime=fb(.264*wp.xz+.74*coarse);
  float spall=smoothstep(.625,.76,.63*lime+.22*grit+.15*grain);
  float worn=smoothstep(.455,.71,.64*coarse+.36*dust+.27*(grit-.5));
  float rust=smoothstep(.37,.77,grit*.6+wash*.4);
  float factor=road?.42:west?.38:poseId==0.?.37:.35;
  float silt=.096*(grain-.5)+.158*(lime-.5)+.095*(dust-.5);
  silt-=.13*spall*(.54+.86*worn);
  silt+=.080*(coarse-.5)-.065*(worn-.27);
  vec3 c=base+factor*(.58+.42*direct)*silt;
  c+=vec3(.012,.002,-.009)*(rust-.45)*factor;
  if(crossing||road){
   // The double centre stripe ends at the raised concrete crossing. Dark
   // paths where tyres scrub the step run across it and on to the asphalt.
   float rut=abs(mod(q.x-704.+.35*sin(.046*q.y),73.)-36.5);
   float tracks=1.-smoothstep(2.,6.,abs(rut-18.)+3.*(dust-.5));
   c-=vec3(.03,.026,.023)*tracks*(.45+worn);
   if(crossing){
    float edge=min(q.y-25.,84.-q.y);
    c-=vec3(.061,.053,.041)*(1.-smoothstep(1.,5.,edge))*(.36+worn);
    c-=vec3(.027,.024,.020)*(.4+.6*(1.-ambient));
   }
  }
  // Poured aprons have separate expansion joints. The capillary line at
  // each joint holds dust even as the exposed slab dries in the sun.
  if(poseId>=90.&&poseId<=92.){
   bool court=poseId==90.,works=poseId==91.;
   // Survey coordinates are the same ground axes and cut slab sizes
   // used by the apron meshes in models.js.
   vec2 start=court?vec2(412.,84.):works?vec2(481.,-265.):vec2(814.,-170.);
   vec2 span=court?vec2(251.,409.):works?vec2(182.,291.):vec2(387.,185.);
   vec2 pitch=court?vec2(35.69,33.99):span/(works?vec2(5.,8.):vec2(11.,5.));
   vec2 fromStart=q-start,toEnd=span-fromStart;
   vec2 local=fromStart-(court?vec2(-.37,1.92):vec2(0.));
   vec2 joint=abs(mod(local+.5*pitch,pitch)-.5*pitch);
   float groove=min(joint.x,joint.y);
   float soil=1.-smoothstep(.38,1.9,groove+.42*(lime-.5));
   float fissureDust=soil*(.72+.57*worn+.31*grit);
   float aggregate=smoothstep(.66,.80,grit);
   float grade=paint.r-(court?.775:works?.64:.73);
   float gap=1.-ambient;
   float chalk=mix(.032,.077,direct)*(.5-wash)+.029*(.5-grit)+.053*aggregate;
   c+=chalk+(court?.103:.152)*grade-(court?.010:.017)*fissureDust;
   c+=vec3(-.006,-.001,-.008)*(1.-direct);
   // The sky reaches the outer penumbra while the narrow umbra
   // immediately under a footing loses most of the diffuse return.
   float recess=1.-smoothstep(.15,.43,ambient);
   float skylight=smoothstep(.88,1.,ambient);
   float edgeLight=direct*(1.-direct);
   float indirect=court?.029*gap-.040*recess:works?.017*skylight:.011*skylight+.038*gap;
   c+=mix(indirect,gap*(court?.267:.059),direct);
   c+=edgeLight*(court?mix(-.098,.213,skylight):works?-.098:-.018);
   c-=vec3(.007,.012,.003)*direct;
   float pebbles=(works?.032:.038)*(grain-.5)+.021*(lime-dust);
   float oxidized=(.31-worn)*.012;
   c+=(pebbles+oxidized)*(1.-.41*direct);
   // Rounded gravel and damp soil collect at the unsealed verge.
   // The raised concrete kerb collects a brighter line of cement dust.
   float siltEdge=fromStart.y+3.1*(dust-.5)+1.4*(lime-.5);
   float verge=1.-smoothstep(.15,court?11.:7.4,siltEdge);
   float apronEdge=1.-smoothstep(.3,6.6,min(fromStart.x,toEnd.y)+2.5*(dust-.5));
   float kerb=1.-smoothstep(.3,11.,toEnd.x+.8*(grit-.5));
   float mud=(.65+.70*worn+.31*grit)*((court?1.24:1.)*verge+(works?.23:.35)*apronEdge);
   c-=vec3(.114,.111,.098)*mud;
   c+=vec3(.095,.093,.083)*kerb*(1.-direct);
   if(court){
    // Soil and litter spreading from the planting strip scatter less direct
    // light than fresh concrete. Abraded kerbstones shed pale dust downhill.
    float grassEdge=1.-smoothstep(.2,21.,siltEdge+2.*(worn-.4));
    float stone=1.-smoothstep(3.,16.,toEnd.x+2.7*(grit-.5));
    float powder=stone*(.70+.68*dust);
    c+=vec3(.105,.102,.091)*powder;
    c+=vec3(.054,.052,.041)*grassEdge*(1.-direct);
    c-=vec3(.232,.227,.208)*grassEdge*direct*(.74+.68*worn);

    // Slabs drain diagonally towards the unsealed verge. Pale grit settles
    // on the raised lip and damp fines cling to its downhill counterpart.
    vec2 face=mod(local+.5*pitch,pitch)-.5*pitch;
    bool longitudinal=joint.x<joint.y;
    float run=longitudinal?face.x:-face.y;
    float lip=(1.-smoothstep(.48,2.1,abs(run)+.25*(grit-.5)))*(.74+.45*lime);
    float fines=longitudinal?mix(.031,.016,direct):mix(.023,.078,direct);
    float chalkLip=longitudinal?mix(.044,.075,direct):.034*direct;
    c+=lip*mix(chalkLip,-fines,smoothstep(-.43,.39,run));
   }
   // The open aprons receive extra fill below raised sills. Foliage
   // scatters the direct beam more gradually than a solid wall.
   if(!works&&direct<.999){
    vec4 caster=texture2D(shadows,.5+(wp.xz+sunlight*wp.y)/3100.);
    float above=unpackH(caster)-wp.y;
    float coverage=smoothstep(.8,5.,above);
    float low=coverage*(1.-smoothstep(24.,51.,above));
    float canopy=smoothstep(99.,100.,caster.b*255.)*coverage;
    float ceiling=unpackH(texture2D(heights,.5+wp.xz/3100.))-wp.y;
    float returnLight=smoothstep(4.,38.,ceiling);
    c+=vec3(.020,.021,.019)*(low+returnLight)*(1.-direct);
    c+=vec3(.065,.056,.042)*edgeLight*(coverage-3.3*canopy);
    if(court){
     // High, detached blockers leave more of the sky visible. The cooler
     // diffuse fill is strongest away from the contact strip.
     float skyGap=smoothstep(18.,76.,above)*smoothstep(.40,.93,ambient);
     c+=vec3(.005,.005,.008)*skyGap*(coverage-canopy)*(1.-direct);
     c-=vec3(.116,.127,.123)*edgeLight*canopy;
     c+=vec3(.037,.042,.044)*edgeLight*(coverage-canopy);
    }
    if(court&&ambient<.97&&coverage>.01){
     // A raised neighbour closes off the sky at a plinth. In dappled
     // shade the same neighbour also returns warm, diffuse light.
     vec2 hit=wp.xz/3100.+.5;
     vec2 reach=vec2(8.5/3100.,0.);
     float x0=unpackH(texture2D(heights,hit-reach.xy))-wp.y;
     float z0=unpackH(texture2D(heights,hit-reach.yx))-wp.y;
     float footing=smoothstep(1.,5.,max(x0,z0));
     float apron=1.-smoothstep(.85,5.,ceiling);
     vec3 bounce=mix(-vec3(.029,.022,.014),vec3(.021,.023,.016),canopy);
     c+=bounce*footing*apron*coverage*(1.-direct)*(.68+.55*worn);
    }
   }
  }
  return c;
 }
