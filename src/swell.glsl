 // Dispersive tide and long waves displace real vertices. Shorter waves
 // modulate the optical normal in the water shader. Elevation goes to
 // zero at the mean waterline to keep the shore continuously connected.
 float tideHeight(vec2 groundXZ,float shore){
  if(shore>=0.){
   vec2 axis=islandAxes(groundXZ);
   float windy=smoothstep(12.,73.,shore)*(1.-smoothstep(122.,261.,shore));
   windy*=smoothstep(298.,565.,axis.x)+.72*(1.-smoothstep(-912.,-756.,axis.y));
   float undulate=n2(axis*vec2(.014,.019));
   float ridge=sin(.082*(axis.y-.27*axis.x)+5.*undulate);
   return clamp(windy*(.33+1.49*undulate+.42*ridge),0.,1.67);
  }
  float bearing=-1.079+.23*spectrum[0].x;
  vec2 wind=vec2(cos(bearing),sin(bearing));
  vec2 q=vec2(dot(groundXZ,wind),dot(groundXZ,vec2(-wind.y,wind.x)));
  q*=1.+spectrum[0].yz*vec2(.3,.4);
  float large=n2(q*vec2(.015,.009)+time*vec2(.087,-.046));
  float chop=n2(q*vec2(.084,.028)+time*vec2(.43,.085));
  vec3 phase=q.x*vec3(.108,.177,.305)+q.y*vec3(.004,-.047,.087)
             +time*vec3(.995,1.424,1.88)+spectrum[1].xyz*3.14159
             +large*vec3(6.84,-8.6,7.41)+chop*vec3(1.51,1.82,-2.14);
  vec3 wave=sin(phase)+.095*sin(phase*2.);
  float swell=dot(wave,vec3(.68,.35,.103)*(1.+spectrum[2].xyz*.52));
  float foam=sin(.187*(-shore/.70)+1.34*time+2.7*n2(groundXZ*.041+vec2(.08,-.13)*time));
  return smoothstep(0.,24.,-shore)*(-swell+.61*foam*(1.-smoothstep(15.,56.,-shore)));
 }
