
   temper=texelFetch(temperMap,ivec2(int(batchID)%128,int(batchID)/128),0);
   pigment=texelFetch(samples,ivec2(0,int(paintID)),0);
   pigment.rgb+=grade*vec3(.025,.025,.024);
   pigment.w+=grade*.0045;
   response=texelFetch(samples,ivec2(1,int(paintID)),0);
   polish=texelFetch(samples,ivec2(2,int(paintID)),0);
   scatterGain=texelFetch(samples,ivec2(3,int(paintID)),0);
   reflectionGain=texelFetch(samples,ivec2(4,int(paintID)),0);
   ageing=texelFetch(samples,ivec2(5,int(paintID)),0);
   interreflection=texelFetch(samples,ivec2(6,int(paintID)),0);
   anisotropy=texelFetch(samples,ivec2(7,int(paintID)),0);
