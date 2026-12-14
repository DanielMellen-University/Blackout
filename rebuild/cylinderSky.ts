// Only rays that outlast the open terrain mesh see the sky. The key
// light points toward +Z in every world: pearl light in that direction,
// arctic blue behind. Direction is in the flight frame, not screen UV.
export const cylinderSky=`
    vec3 axialLight(vec3 d){
      return mix(vec3(.792,.895,.984),vec3(.987,.943,.833),.5+.5*d.z);
    }
    vec3 skyColor(vec3 d){
      // The opening is just a few pixels wide. A continuous falloff
      // keeps subpixel shifts stable with no texture samples or sun disc.
      float cone=dot(d.xy,d.xy);
      float core=1./(1.+12000.*cone);
      vec3 white=mix(vec3(.912,.969,.997),vec3(.997,.994,.959),.5+.5*d.z);
      return mix(mix(axialLight(d),white,core),haze,smoothstep(.0015,.008,cone));
    }
`
