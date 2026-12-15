  // Preserve a constant bevel radius when a stamping is stretched.
  if(sheet == -1.5){
    vec3 size = vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    float radius = min(.92,.26*min(min(size.x,size.y),size.z));
    vec3 core = (position - .1*normal)/.8;
    localPosition = core + (normal - 2.*core)*radius/size;
    localNormal = normalize(normal*size);
  }
