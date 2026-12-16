uniform mat4 refineryFrame;
vec3 refinerySurface(vec3 normal,vec3 eye,vec3 light,float sun,float ambient,float grain){
  vec3 q=(refineryFrame*vec4(wp,1.)).xyz;
  vec3 n=normalize(mat3(refineryFrame)*normal);
  vec3 v=normalize(mat3(refineryFrame)*eye);
  vec3 reflection=reflect(-v,n);
  float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
  float key=max(0.,dot(normal,light));
  float up=max(n.y,0.);
  float highlight=clamp(dot(normal,normalize(light+eye)),0.,1.);
  float gloss=pow(highlight,43.)+.54*pow(highlight,250.);
  vec2 st=q.xz+q.y*vec2(.46,.93);
  float rust=fb(st*.065);
  float pits=fb(st*.63);
  float scale=fb(vec2((q.x-q.z)*.18,q.y*.012));
  float corrosion=smoothstep(.515,.672,.48*rust+.29*pits+.23*scale);
  float wear=smoothstep(.59,.8,.49*pits+.3*rust+.21*grain);
  float ao=.32+.68*ambient;
  float direct=sun*sqrt(key);
  float band=atan(reflection.x,reflection.z)+.09*(pits-.5);
  float window=pow(max(0.,cos(band-2.11)),16.)+.63*pow(max(0.,cos(band+.69)),19.);
  float strip=pow(max(0.,cos(band-1.54)),68.)+.41*pow(max(0.,cos(band+2.35)),43.);
  float sky=smoothstep(-.4,.62,reflection.y);
  vec3 lighting=vec3(.39,.39,.41)*ao+vec3(1.,.876,.74)*direct;
  float sparkle=.13*sky+.64*window+.80*strip+.21*edge;
  sparkle*=.87+.31*scale+.32*(pits-.5);
  vec3 warm=vec3(1.,.966,.88);
  float patina=1.+.26*(rust-.5)+.19*(pits-.5)+.11*(grain-.5);
  vec3 color;
  if(paint.r>.7&&paint.g>.42&&paint.b<.46){
    float top=.074+.34*sky+.11*up+.17*direct;
    float flash=pow(max(0.,cos(band+.3)),21.)+.82*pow(max(0.,cos(band-1.6)),17.);
    float cleave=pow(max(0.,sin(5.*band+reflection.y*2.35)),8.);
    color=paint*top*patina+vec3(1.,.59,.18)*(.34*window+.48*strip)*ao;
    color+=vec3(1.,.97,.83)*(gloss+.045*edge+1.23*flash*sky+1.04*cleave*sky)*(.76+.24*sun);
    color+=vec3(1.,.57,.087)*.68*pow(edge,.45);
    color+=vec3(.39,.21,.03)*pow(max(0.,cos(4.*band+reflection.y*2.35)),6.);
  }else if(paint.r>paint.g*2.){
    color=mix(paint,vec3(.39,.34,.28),wear)*lighting*patina*.83;
    color+=warm*(.09*sparkle+.25*gloss*sun)+.21*wear;
    if(paint.r>.95)color=paint+.4*gloss;
  }else if(paint.r>paint.b+.14){
    color=paint*lighting*patina+.042*sparkle;
  }else{
    float polish=smoothstep(.13,.74,paint.r);
    float base=.215*ao+.25*direct+.05*up;
    color=paint*base*patina;
    color+=warm*(sparkle*(.10+.81*polish)+gloss*sun*.62)*(.44+.56*ao);
    color+=warm*(.21*sky+.07*window)*polish*smoothstep(.04,.5,n.y);
    float rim=pow(max(0.,cos(band-1.01)),88.);
    color+=warm*(.34*rim+.19*strip+.11*window)*smoothstep(.17,.24,paint.r);
    if(paint.r>.83)color+=warm*(.27*sky+.26*window);
    if(paint.r>.20&&paint.r<.24)color+=warm*pow(max(0.,cos(band-1.11)),60.)*(.25+.34*sky);
    color+=vec3(.063,.028,.004)*scale*polish;
    color=mix(color,vec3(.23,.135,.071)*lighting,corrosion*.62);
    color+=wear*.13;
    if(paint.r<.10)color*=.18;
    float scratch=fb(vec2((q.x-q.z)*.026,q.y*.76));
    color+=.11*polish*(scratch-.5);
    color+=.12*edge*polish;
    float dross=fb(st*.065+rust);
    color=mix(color,vec3(.31,.18,.082)*(ao+.32*direct),polish*smoothstep(.55,.79,dross*.76+.24*rust)*.78);
  }
  // Contact shading along the floor, especially beneath the rim and pipes.
  if(q.y<40.){
    float radius=length(vec2(q.x+103.,abs(q.z)-278.));
    float tray=length(q.xz-vec2(234.,33.));
    float damp=min(smoothstep(130.,201.,radius),smoothstep(138.,180.,tray));
    color*=.44+.56*damp;
    color+=.12*wear+.22*edge;
    if(paint.r>.3&&up>.8)color*=.73;
  }
  color*=.72+.28*ao;
  color+=.033*(grain-.5);
  float peak=max(color.r,max(color.g,color.b));
  if(peak>.88)color*=(.88+.12*(1.-exp(-8.*(peak-.88))))/peak;
  return color;
}

// Soft contact shadow for the optional white reference view. Measure
// against the same polygon used to extrude the foundation.
uniform bool isolateModel;
uniform vec2 foundation[18];
vec3 studioFloor(){
  vec2 q=(refineryFrame*vec4(wp,1.)).xz;
  vec2 ramp=abs(q-vec2(499.,65.))-vec2(108.5,184.5);
  float d=length(max(ramp,0.));
  for(int i=0;i<18;i++){
    vec2 a=foundation[i],edge=foundation[(i+1)%18]-a;
    vec2 delta=q-a;
    d=min(d,length(delta-edge*clamp(dot(delta,edge)/dot(edge,edge),0.,1.)));
  }
  return vec3(1.-.72*exp(-.115*max(0.,d-3.))-.12*exp(-.043*d));
}
