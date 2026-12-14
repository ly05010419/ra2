
 varying vec2 coord;
 uniform vec4 spectrum[12];
 const float time=0.;
 const vec3 wp=vec3(0.);
 #include <tidal/noise>#include <tidal/ocean-field>
 void main(){
  float height=coastStatic((coord-.5)*6000.);
  float encoded=clamp(floor(32768.+height*16.+.5),0.,65535.);
  vec2 slope=.5+(.2*2048./6000.)*vec2(dFdx(height),dFdy(height));
  gl_FragColor=vec4(vec2(floor(encoded/256.),mod(encoded,256.))/255.,slope);
 }
 