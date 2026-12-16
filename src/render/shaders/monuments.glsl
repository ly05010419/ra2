uniform mat4 radarFrame,barracksFrame,dishFrame,auxFrame;
uniform highp sampler3D monumentVolume;
float shelterAt(bool radar,vec3 p,vec3 n,float radius){
  vec2 occ=textureLod(monumentVolume,(p+n*radius+vec3(504.,48.,504.))/vec3(1008.,1536.,1008.),log2(radius/8.)).rg;
  return radar?occ.r:occ.g;
}
// Project the four braces along the key light onto the curved metal.
float spokeShade(vec3 q){
  vec2 slope=vec2(-.46,-1.03);
  vec2 samplePoint=q.xz-q.y*slope;
  float shade=1.-smoothstep(70.,95.,length(samplePoint+200.*slope));
  for(int i=0;i<4;i++){
    float a=1.5707963*float(i)+(i%2==0?.45:.25);
    vec2 axis=vec2(sin(a),cos(a));
    vec2 delta=samplePoint-293.*axis;
    vec2 arm=-218.*axis-199.*slope;
    float t=clamp(dot(delta,arm)/dot(arm,arm),0.,1.);
    float d=length(delta-t*arm);
    shade=max(shade,1.-smoothstep(6.,12.+6.*t,d));
  }
  return shade;
}
vec3 castSurface(mat4 frame,bool radar,vec3 normal,vec3 eye,float sun,float ambient,float grain){
  vec3 p=(frame*vec4(wp,1.)).xyz;
  vec3 n=normalize(mat3(frame)*normal);
  vec3 v=normalize(mat3(frame)*eye);
  vec3 r=reflect(-v,n);
  float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
  vec2 st=p.xz+vec2(.64,.89)*p.y;
  float mottling=fb(st*.065);
  float speck=fb(st*.39);
  float stains=fb(st*.18+vec2(mottling,.36*speck));
  float rust=smoothstep(.57,.74,.36*mottling+.49*stains+.15*grain);
  float contact=.62*shelterAt(radar,p,n,14.)+.8*shelterAt(radar,p,n,32.)+.96*shelterAt(radar,p,n,70.);
  float ao=(.8+.2*ambient)*(1.-.62*min(1.,contact));
  vec3 key=normalize(radar?vec3(-.72,.88,.29):vec3(-.52,.85,.66));
  float light=max(0.,dot(n,key));
  float top=max(n.y,0.);
  float gloss=max(0.,dot(r,key));
  float highlight=pow(gloss,23.)+.86*pow(gloss,122.);
  float sky=smoothstep(-.4,.75,r.y);
  float angle=atan(r.x,r.z);
  float window=pow(max(0.,cos(angle+1.37)),22.)+.44*pow(max(0.,cos(angle-1.6)),32.);
  float glint=pow(max(0.,cos(angle+.68)),14.)*.47;
  float fade=.9+.26*(mottling-.5)+.19*(speck-.5)+.10*(grain-.5);
  if(!radar)fade=.93+.085*(mottling-.5)+.058*(speck-.5)+.04*(grain-.5);
  vec3 col=paint*(.34+.42*light+.11*top+.17*sun)*fade;
  float spec=.15*edge+.7*highlight+.16*sky+.34*window+.15*glint;
  bool enamel=paint.r>paint.g*1.52;
  if(enamel){
    col+=paint*(.17+.12*light)+vec3(1.,.89,.81)*(.18*spec+.19*highlight);
  }else{
    col+=vec3(.95,.954,1.)*spec*smoothstep(.13,.56,paint.r);
  }
  col=mix(col,vec3(.38,.235,.12)*(.47+light),rust*(radar?.52:.09));
  if(radar)col+=smoothstep(.72,.86,speck)*.17;
  if(radar){
    if(enamel||paint.r>.94){
      col+=.09*paint;
      col=mix(col,vec3(.46,.22,.11),rust*.55);
    }
    if(abs(paint.r-.49)<.006)col+=vec3(.91,.9,.87)*.24*pow(top,4.);
  }else{
    float facing=max(0.,dot(n,normalize(vec3(-.25,.25,1.))));
    float stripe=pow(max(0.,cos(angle+1.12)),8.);
    float softbox=pow(max(0.,dot(r,normalize(vec3(-.68,.16,.76)))),7.);
    float shine=.075*facing+.21*stripe+.12*softbox;
    col+=paint*(.055+.13*light+.12*facing);
    col+=vec3(.97,.95,1.)*shine*(enamel?.52:1.)*smoothstep(.2,.62,paint.r);
    if(paint.r>.83&&paint.g<.12)col+=paint*.38;
    if(p.y>1100.)col+=.065*paint;
    if(!enamel){
      col*=.84+.13*(stains-.5);
      col+=.048*smoothstep(.45,.72,speck);
    }
    // Long studio reflections follow the smooth steel contours.
    float brush=fb(vec2(st.x*.065,p.y*1.14));
    col*=.98+.055*(brush-.5);
    float band=pow(max(0.,cos(angle+1.23)),12.);
    if(p.y>418.&&paint.r>.42)col+=vec3(1.,.945,.93)*(.115*band+.06*softbox);
    if(p.y<435.&&paint.r>.58)col+=.07*light;
    if(p.y<410.&&paint.r>.83&&paint.g<.12)col*=.8;
  }
  if(radar&&abs(paint.b-.765)<.003){
    vec3 q=((p.y>565.?dishFrame:auxFrame)*vec4(wp,1.)).xyz;
    float a=atan(q.x,q.z),d=length(q.xz);
    float segment=floor(a*5.093);
    float brush=fb(vec2(a*3.8,d*1.5));
    float radial=fb(vec2(a*210.,d*.03));
    float sweep=smoothstep(-.65,.53,.74*r.x-.91*r.y);
    float h=(p.y-836.)/300.;
    float bright=smoothstep(-.6,.85,(p.x-30.)/450.-1.28*h);
    float tone=.23+.63*bright+.096*sky-.052*sweep;
    float inset=length(q.xz-vec2(115.,-74.));
    float inner=1.-smoothstep(148.,154.,inset);
    tone+=.008*inner-.23*exp(-abs(inset-154.)*.44);
    if(p.y<565.)tone=.21+.63*smoothstep(-.6,.8,(p.x-207.)/130.-(p.y-395.)/130.)+.1*sky;
    if(p.y>565.){
      tone*=1.-.4*spokeShade(q);
      tone+=.075*pow(bright,4.);
    }
    float seam=min(abs(fract(a*5.093+.5)-.5)*d*.196,abs(fract(d/49.+.5)-.5)*49.);
    tone*=.98+.13*(brush-.5)+.09*(radial-.5)+.04*cos(segment*2.7)+.09*(speck-.5);
    tone*=.85+.15*smoothstep(.15,.95,seam);
    tone+=.052*(grain-.5);
    col=vec3(.98,.974,.96)*tone*(.85+.15*sun);
  }else{
    col*=ao*(.89+.11*sun);
  }
  col+=.054*edge;
  float peak=max(col.r,max(col.g,col.b));
  if(peak>.9)col*=(.9+.1*(1.-exp(-10.*(peak-.9))))/peak;
  return col;
}
