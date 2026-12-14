 float hash2(vec2 uv){
  vec3 p=fract(uv.xyx*vec3(.1031,.103,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
 }
#ifdef LIVE_RENDERING
 uniform highp sampler2D noiseMap;
#endif
 float n2(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
#ifdef LIVE_RENDERING
  return texture2D(noiseMap,(i+f+.5)/256.).r;
#else
  return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+1.),f.x),f.y);
#endif
 }
