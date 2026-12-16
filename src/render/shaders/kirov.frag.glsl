varying vec3 p,n,eye,tint;
float grit(vec3 q){
  vec3 h=fract(q*.1031);h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
}
void main(){
  vec3 N=normalize(n),V=normalize(eye),R=reflect(-V,N);
  float key=max(0.,dot(N,normalize(vec3(.48,.84,.38))));
  float edge=pow(1.-clamp(dot(N,V),0.,1.),3.);
  float soft=pow(max(0.,dot(N,normalize(vec3(.12,.75,.64)))),14.);
  float stripe=pow(max(0.,cos(atan(R.z,R.y)-1.63)),16.);
  float sky=smoothstep(-.22,.93,R.y);
  float fleck=grit(floor(p*2.8));
  float patina=grit(floor(p*.24));
  vec3 color=tint*(.47+.73*key);
  float shine=.32*stripe+.44*soft+.21*sky+.29*edge;
  if(tint.r>.94 && tint.g>.69){
    float angle=atan(p.y,p.z);
    vec2 grid=vec2((p.x+52.)/16.,angle*16./6.283185);
    vec2 d=abs(fract(grid+.5)-.5);
    float seam=1.-smoothstep(.004,.023,min(d.x,d.y));
    color=mix(vec3(.39,.21,.062),vec3(.99,.756,.32),.15+.62*key+.18*sky);
    color+=vec3(1.,.84,.5)*(.23*sky+.85*stripe+.18*edge);
    color+=vec3(.9,.91,.72)*(.29*soft+.29*pow(stripe,4.));
    color-=vec3(.18,.17,.12)*pow(max(0.,cos(atan(R.z,R.y)+.41)),13.);
    color*=.92+.12*grit(floor(vec3(grid,1.)))-.33*seam;
    color+=.13*smoothstep(.011,.026,d.x)*(1.-smoothstep(.026,.043,d.x));
    float under=min(abs(p.x-65.),min(abs(p.x),abs(p.x+52.)));
    color*=.65+.35*smoothstep(2.,8.,under);
  }else if(tint.r>tint.g*2.){
    color*=.83+.18*sky;
    color+=tint*.082+.24*shine;
    color+=.57*pow(max(0.,dot(N,normalize(vec3(.44,.67,.67)))),54.);
  }else{
    color+=shine*smoothstep(.07,.53,tint.r);
  }
  color*=.95+.09*fleck+.06*(patina-.5);
  gl_FragColor=vec4(color,1.);
}
