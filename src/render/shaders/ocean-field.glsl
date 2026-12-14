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

