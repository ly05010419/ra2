
   varying vec2 uv0,phase;
   varying float opacity;
   varying vec3 steamLight;
   uniform float coverageScale;
   uniform highp sampler2D noiseMap;
   float randomSteam(vec2 p){
    vec3 u=fract(vec3(p.xyx)*vec3(.1027,.091,.0942));
    u+=dot(u,u.zyx+31.7);
    return fract((u.x+u.y)*u.z);
   }
   float turbulence(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    if(coverageScale>1.)return texture2D(noiseMap,(i+f+.5)/256.).r;
    return mix(mix(randomSteam(i),randomSteam(i+vec2(1.,0.)),f.x),
        mix(randomSteam(i+vec2(0.,1.)),randomSteam(i+vec2(1.)),f.x),f.y);
   }
   void main(){
    float a=max(0.,1.-dot(uv0,uv0));
    vec2 p=uv0*3.4+phase*6.;
    float disturbance=.55*turbulence(p)+.31*turbulence(p*2.7)+.14*turbulence(p*6.6);
    float coverage=smoothstep(.15,.83,disturbance+.219*a);
    float alpha=a*a*opacity*coverage;
    gl_FragColor=vec4(steamLight+.074*uv0.y,coverageScale==1.?alpha:1.-pow(1.-alpha,coverageScale));
   }