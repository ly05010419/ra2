 // Brushed and rolled steel has a second specular lobe aligned with the
 // extrusion axis. The wide lobe reflects the clear sky, the fine lobe
 // catches the sun. Both rotate as a function of eye and surface normal.
 vec3 metalFinish(vec3 n,vec3 eye,vec3 light,float sun,float sky,float ao,float grain,float streak){
  vec3 ray=reflect(-eye,n);
  float grazing=1.-clamp(dot(n,eye),0.,1.);
  float zinc=smoothstep(.35,.76,paint.b);
  float blue=smoothstep(.035,.21,paint.b-paint.r);
  float brass=smoothstep(.17,.37,paint.r-paint.b);
  float roughness=.107+.16*(1.-zinc)+.085*(grain-.5)+.055*streak;
  float spec=pow(max(0.,dot(ray,light)),.76/(roughness*roughness));
  float roll=smoothstep(.08,.75,sky)*(1.-smoothstep(.76,.985,sky));
  float strip=pow(max(0.,dot(ray,normalize(vec3(.32,.68,-.83)))),5.);
  float back=pow(max(0.,dot(ray,normalize(vec3(-.77,.5,.65)))),5.);
  float lateral=pow(max(0.,1.-abs(ray.y-.28)),8.);
  float glint=smoothstep(.06,.68,dot(n,light));
  vec3 chrome=mix(vec3(.74,.83,1.),vec3(1.,.98,.93),zinc);
  chrome=mix(chrome,vec3(1.,.865,.63),brass);
  vec3 skyLight=vec3(.098,.126,.159)*(strip+.81*back)+vec3(.045,.054,.072)*lateral;
  skyLight+=blue*vec3(.018,.029,.064)*(.24+.76*sky);
  skyLight*=.45+.53*roll+.43*zinc;
  vec3 hot=chrome*(spec*(.17+.28*zinc+.1*brass)+glint*(.015+.028*brass));
  vec3 fill=skyLight*(.42+.58*sun)+chrome*.084*pow(grazing,3.);
  return hot*sun+fill*ao;
 }
