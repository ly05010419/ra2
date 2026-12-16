uniform mat4 factoryFrame;
uniform highp sampler3D factoryVolume;
float factoryCover(vec3 p,vec3 n,float radius){
  vec3 uvw=(p+n*radius+vec3(480.,36.,720.))/vec3(960.,816.,1440.);
  return textureLod(factoryVolume,uvw,log2(radius/6.)).r;
}
// Shared steel finish. Each building samples its own local occlusion field.
vec3 factoryFinish(vec3 p,vec3 n,vec3 v,float contact,float sun,float ambient,float grain){
  vec3 r=reflect(-v,n);
  float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
  vec2 st=p.xz+vec2(.73,.41)*p.y;
  float mottling=fb(st*.074);
  float scratches=fb(st*.32);
  float textureGain=.97+.18*(mottling-.5)+.1*(scratches-.5)+.052*(grain-.5);
  float top=max(n.y,0.);
  float key=max(0.,dot(n,normalize(vec3(-.72,.92,.28))));
  float sheen=max(0.,dot(r,normalize(vec3(-.63,1.,.35))));
  float strip=pow(max(0.,dot(normalize(r.xy),normalize(vec2(-.35,1.)))),15.);
  float lightbox=pow(max(0.,dot(r,normalize(vec3(.32,.68,.59)))),18.);
  float glint=pow(sheen,20.)+.62*pow(sheen,86.)+.36*lightbox;
  float ao=(.75+.25*ambient)*(1.-.72*min(1.,contact));
  float window=pow(max(0.,dot(r,normalize(vec3(-.72,.59,-.34)))),16.);
  float band=pow(max(0.,cos(atan(r.x,r.z)+1.55)),18.);
  glint+=.9*window+.71*pow(sheen,105.);
  float front=pow(max(0.,dot(r,normalize(vec3(-.8,.59,.19)))),17.);
  float lit=(.37+.39*key+.24*top+.18*sun)*textureGain;
  float glimmer=pow(max(0.,dot(r,normalize(vec3(-.77,.57,.45)))),12.);
  float skylight=pow(max(0.,dot(r,normalize(vec3(-.25,.84,-.43)))),24.);
  float weather=smoothstep(.57,.74,.57*scratches+.43*mottling);
  vec3 color=paint*lit;
  if(paint.r>.98&&paint.b<.09){
    return paint+vec3(.07,.1,.16);
  }else if(paint.r>paint.g*2.){
    color=paint*(lit+.055)+vec3(.25,.2,.19)*(.52*strip+.36*edge+glint);
    color=mix(color,vec3(.86,.64,.54),weather*.24);
    color+=vec3(.14,.11,.09)*pow(key,12.)+vec3(.075,.06,.05)*smoothstep(.2,.8,n.y);
  }else if(paint.r>paint.b+.29){
    color=paint*(.72*lit+.25*strip+.08*edge+.08*key)+vec3(1.,.91,.73)*(.74*glint+.16*strip+.29*band+.36*glimmer);
    color+=vec3(1.,.94,.76)*(.53*front+.24*glimmer+.39*skylight);
    color+=paint*.15*pow(max(0.,cos(atan(r.x,r.z)*5.)),5.);
  }else if(paint.r>paint.b+.045){
    color+=.09*edge+.04*weather+.05*key;
    if(p.y<46.&&top>.82){
      vec2 uv=abs(fract(p.xz/93.)-.5)*93.;
      float seam=min(uv.x,uv.y);
      color*=.72+.28*smoothstep(.1,1.5,seam);
    }
  }else{
    color*=.97;
    float polish=smoothstep(.17,.74,paint.r);
    color+=vec3(.91,.935,1.)*polish*(.42*strip+.58*glint+.35*glimmer+.22*edge+.06*weather+.18*band);
    color+=vec3(.056,.068,.103)*polish*smoothstep(-.4,.62,r.y);
    color+=.06*edge+vec3(.46,.51,.61)*front*smoothstep(.22,.62,paint.r);
    color+=.16*skylight*polish;
  }
  if(poseId==62.&&p.y<46.)color+=.04;
  color*=ao*(.93+.07*sun);
  color+=.10*pow(edge,1.1)*(.51+.49*ao);
  float peak=max(color.r,max(color.g,color.b));
  if(peak>.9)color*=(.9+.1*(1.-exp(-10.*(peak-.9))))/peak;
  return color;
}
vec3 factorySurface(vec3 normal,vec3 eye,float sun,float ambient,float grain){
  vec3 p=(factoryFrame*vec4(wp,1.)).xyz;
  vec3 n=normalize(mat3(factoryFrame)*normal);
  vec3 v=normalize(mat3(factoryFrame)*eye);
  float contact=.66*factoryCover(p,n,11.)+.79*factoryCover(p,n,25.)+.93*factoryCover(p,n,58.);
  return factoryFinish(p,n,v,contact,sun,ambient,grain);
}
