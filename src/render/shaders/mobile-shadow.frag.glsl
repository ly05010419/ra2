
 varying vec3 wp;
 flat varying float poseId;
 void main(){
  float height=clamp(wp.y+12.,0.,255.);
  gl_FragColor=vec4(floor(height)/255.,fract(height),poseId/255.,1.);
 }