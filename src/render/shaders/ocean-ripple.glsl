 // World-locked layers of swell, chop and fine ripples. Both factions and
 // both render modes sample the same field across the whole island.
 vec2 oceanWaves(){
  vec2 flow=vec2(.57,.33)*time;
  vec2 w=mat2(.86,.51,-.51,.86)*islandAxes(wp.xz)*2.04;
  float swell=fb(w*vec2(.014,.028)+flow*.23);
  float chop=fb(w*vec2(.052,.109)+flow+swell*2.);
  float ripple=fb(w*vec2(.32,.54)-flow+chop*3.);
  return vec2(.48*swell+.37*chop+.15*ripple-.5,ripple);
 }
 vec3 water(vec2 waves,float shore,vec3 eye){
  float sky=1.-smoothstep(.15,.83,eye.y);
  vec3 sea=mix(vec3(.103,.163,.213),vec3(.148,.211,.271),sky);
  sea+=vec3(.28,.29,.34)*waves.x;

  // A thin, broken wash along the sand follows the moving waterline.
  float depth=-shore/.70;
  float wash=1.-smoothstep(0.,18.,depth+waves.x*23.);
  float foam=wash*smoothstep(.35,.76,waves.y+waves.x*.48+.14*wash);
  return mix(sea,vec3(.76,.83,.85),foam*.72);
 }
