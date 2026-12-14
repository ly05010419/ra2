
 uniform sampler2D exposureFrame;
 uniform vec2 pixel;
 varying vec2 coord;
 #include <tidal/contact>
 vec3 glare(vec2 uv){
  vec3 c=texture2D(exposureFrame,uv).rgb;
  return c*smoothstep(.70,1.,dot(c,vec3(.21,.72,.07)));
 }
 void main(){
  vec2 step0=pixel*vec2(.31,.28);
  vec3 c=(texture2D(exposureFrame,coord+step0).rgb+
          texture2D(exposureFrame,coord-step0).rgb+
          texture2D(exposureFrame,coord+vec2(step0.x,-step0.y)).rgb+
          texture2D(exposureFrame,coord+vec2(-step0.x,step0.y)).rgb)*.25;
  vec2 d=vec2(1.,0.);
  vec3 glow=vec3(0.),local=vec3(0.);
  for(int j=0;j<12;j++){
   vec3 near=texture2D(exposureFrame,coord+pixel*d*(1.15+.46*float(j))).rgb;
   local+=near;
   glow+=near*smoothstep(.70,1.,dot(near,vec3(.21,.72,.07)));
   d=mat2(-.737,.676,-.676,-.737)*d;
  }
  vec2 relief=reliefShading();
  c*=1.-.104*relief.x;
  c+=vec3(.045,.054,.062)*relief.y*smoothstep(.11,.57,c);
  c+=(1.-c)*glow*.008;
  // Fine contrast for the stacks, coping stones and brushed steel.
  float edge=dot(c-local/12.,vec3(.24,.68,.08));
  c+=.061*clamp(edge,-.123,.164);
  c+=.006*smoothstep(.28,.62,c)-.006*(1.-smoothstep(.20,.36,c));
  gl_FragColor=vec4(c,1.);
 }