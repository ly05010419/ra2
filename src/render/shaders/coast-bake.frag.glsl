
 varying vec2 coord;
 uniform vec4 spectrum[12];
 const float time=0.;
 const vec3 wp=vec3(0.);
 #include <tidal/noise>#include <tidal/ocean-field>
 void main(){
  float height=coastStatic((coord-.5)*6000.);
  float encoded=clamp(floor(32768.+height*16.+.5),0.,65535.);
  gl_FragColor=vec4(vec2(floor(encoded/256.),mod(encoded,256.))/255.,0.,1.);
 }
 