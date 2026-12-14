
   attribute vec3 origin;
   attribute vec4 drift;
   uniform float time;
   varying vec2 uv0;
   varying float opacity;
   varying vec2 phase;
   varying vec3 steamLight;
   void main(){
    float t=fract(drift.x+time*.063);
    float d=355.*t;
    float radius=5.1+46.*t;
    float rise=16.*(1.-exp(-d*.072))+2.88*sqrt(d);
    vec3 center=origin+vec3(-.72*d,rise,.693*d);
    float curl=sin(t*19.-time*.84);
    center+=radius*smoothstep(0.,.122,t)*vec3(.69*sin(drift.y),.79*sin(drift.z)+.24*curl,.87*cos(drift.y));
    center.y+=5.*smoothstep(0.,.18,t)*sin(13.*t+time*.48);
    vec4 p=viewMatrix*vec4(center,1.);
    uv0=position.xy;
    p.xy+=uv0*radius*(.89+.65*drift.w);
    gl_Position=projectionMatrix*p;
    opacity=(.224-.148*t)*(1.-smoothstep(.46,1.,t))*(.44+.56*smoothstep(0.,.04,t));
    phase=drift.yz+vec2(.045*time,.028*time);
    float warm=.87+.093*sin(drift.z)+.063*curl;
    steamLight=vec3(.816,.758,.655)*warm;
   }