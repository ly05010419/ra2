 // Each continuous sheet has a single set of optical characteristics.
 // The incident and reflected directions are evaluated on its real normals.
 uniform highp sampler2D panelMap;
 vec3 panelFinish(vec3 N,vec3 V,vec3 L,float occlusion,float direct,int label){
  ivec2 start=ivec2((label%128)*4,label/128);
  vec4 surface=texelFetch(panelMap,start,0);
  vec4 skylight=texelFetch(panelMap,start+ivec2(1,0),0);
  vec4 gloss=texelFetch(panelMap,start+ivec2(2,0),0);
  vec4 rim=texelFetch(panelMap,start+ivec2(3,0),0);
  vec3 r=reflect(-V,N);
  float exposed=clamp(.44+.37*occlusion+.19*direct,0.,1.);
  float cosine=clamp(dot(N,L),0.,1.);
  float facing=clamp(dot(N,V),0.,1.);
  vec3 base=vec3(1.,.981,.962)*surface.x+vec3(1.,.15,-.82)*surface.y;
  vec3 color=base*exposed+vec3(.92,.98,1.)*surface.z*(1.-occlusion);
  color+=vec3(1.,.95,.84)*surface.w*direct*(.46+.54*cosine);
  float horizon=1.-smoothstep(.0,.44,abs(r.y-.11));
  float high=pow(max(0.,dot(r,L)),8.)*direct;
  float sheen=dot(skylight,vec4(.5+.5*N.y,N.x,N.z,N.y*N.y))*occlusion;
  float broad=dot(gloss,vec4(horizon*occlusion,high,(1.-facing)*occlusion,direct*cosine*cosine));
  float edges=dot(rim,vec4(r.x,r.z,r.y,2.*r.y*r.y-1.))*occlusion;
  color+=vec3(.86,.95,1.)*sheen+vec3(1.,.975,.925)*broad+vec3(.94,.97,1.)*edges;
  return clamp(color,vec3(-.122),vec3(.122));
 }
 // Concrete panels cure separately. The dark edge of a pour comes from
 // damp cement drawn in at the contraction joints. Dry chalk is much
 // thinner on the sunken lip than the broad band of damp concrete.
 vec3 slabFinish(int slab,vec2 local,float sun,float sky,float grit,float grain){
  int row=4096+slab;
  ivec2 start=ivec2((row%128)*4,row/128);
  vec4 mixGrade=texelFetch(panelMap,start,0);
  vec4 wet=texelFetch(panelMap,start+ivec2(1,0),0);
  vec4 aggregate=texelFetch(panelMap,start+ivec2(2,0),0);
  vec4 dust=texelFetch(panelMap,start+ivec2(3,0),0);
  vec4 distanceToJoint=clamp(vec4(local,1.-local),0.,1.);
  vec4 wick=exp(-5.3*distanceToJoint);
  vec4 lip=1.-smoothstep(vec4(.013),vec4(.081),distanceToJoint);
  float moisture=dot(wick,wet)*(.78+.46*grit);
  float quartz=dot(lip,aggregate)*(.76+.48*grain);
  float flux=.36+.40*sun+.24*sky;
  float tone=dot(mixGrade.xyz,vec3(flux,sun,1.-sky));
  float drying=sun*(1.-sun)*4.;
  float chalk=dot(dust,vec4(drying,sky*(1.-sun),sun*sky,1.-abs(2.*sky-1.)));
  vec3 c=vec3(1.,.981,.953)*tone+vec3(1.,.05,-.89)*mixGrade.w*flux;
  c+=vec3(.92,.948,1.)*chalk+flux*(vec3(.98,.95,.89)*moisture+quartz);
  return clamp(c,vec3(-.155),vec3(.155));
 }
