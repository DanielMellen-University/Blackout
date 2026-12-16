import { lengthScale } from './scale'
import * as T from 'three'
import { racingFinish, Region } from './livery'

// Local +Z is the nose. Each row wraps a section, with the same vertex
// ordering along its length. The UVs are local to each painted region.
type Point = [x: number, y: number, z: number, u: number, v: number]
type BodyRow = [z: number, halfWidth: number, top: number, rim: number, bottom: number]
type FoilRow = [span: number, aft: number, fore: number, depth: number, rise: number]

function exterior() {
  const xyz: number[] = [], uv: number[] = [], regions: number[] = [], index: number[] = []
  function surface(id: Region, rows: Point[][], reverse = false) {
    const count = rows[0]!.length
    for (const [i, row] of rows.entries()) {
      const base = regions.length
      for (const [j, [x, y, z, u, v]] of row.entries()) {
        xyz.push(x, y, z)
        uv.push(u, v)
        regions.push(id)
        if (!i) continue
        const a = base + j, b = base + (j + 1) % count
        if (reverse) index.push(a, b, a-count, b, b-count, a-count)
        else index.push(a, a-count, b, b, a-count, b-count)
      }
    }
  }

  // One continuous chine from the nose to the rear deck. The shoulder
  // spreads into the wing, while the underside narrows to a curved keel.
  const outline = [
    [0,1],[.22,.972],[.39,.842],[.54,.63],[.61,.566],[.71,.51],
    [.93,.18],[.99,.07],[1,0],[.97,-.055],[.74,-.22],[.68,-.32],
    [.57,-.69],[.45,-.87],[.24,-.98],[0,-1]
  ] as const
  const body: BodyRow[] = [
    [-5.75,.76,.76,0,-.76],[-5.36,.92,.86,.02,-.83],[-4.9,1.21,.92,.02,-.87],
    [-4.25,1.68,.985,.035,-.91],[-3.44,2.02,.974,.055,-.96],
    [-2.58,2.29,1.035,.093,-1.03],[-1.33,2.34,1.105,.12,-1.09],
    [-.1,2.19,1.2,.17,-1.115],[.85,1.98,1.21,.205,-1.1],
    [1.64,1.22,1.11,.23,-1.05],[2.28,1.014,.98,.23,-.98],
    [2.96,.97,.895,.19,-.76],[3.65,.92,.801,.16,-.64],
    [4.27,.817,.71,.128,-.535],[4.89,.704,.59,.099,-.445],
    [5.59,.568,.45,.068,-.34],[6.39,.392,.295,.046,-.218],
    [7.09,.216,.166,.03,-.109],[7.5,.094,.086,.022,-.038],
    [7.63,0,.02,.02,.02]
  ]
  surface(Region.Hull, body.map(([z,w,top,rim,bottom]) => {
    const round = T.MathUtils.smoothstep(-z,3.1,5.65)
    const nose = T.MathUtils.smoothstep(z,.45,3.85)
    const half = outline.map(([u,v]): Point => {
      const a = Math.atan2(u,v)
      const bow = v>0 ? .56*Math.sqrt(1-u*u)+.44*v : v
      const chine = v<0 ? T.MathUtils.lerp(u,.82*Math.sqrt(1-v*v)+.18*u,nose) : u
      const x = T.MathUtils.lerp(chine,Math.sin(a),round)
      const h = T.MathUtils.lerp(T.MathUtils.lerp(v,bow,nose),Math.cos(a),round)
      return [w*x,rim+h*(h>0 ? top-rim : rim-bottom),z,x,h]
    })
    return half.concat(half.slice(1,-1).reverse().map(([x,y,z,u,v]) => [-x,y,z,u,v] as Point))
  }))

  // Recess the ends of the bubble into the crown. Keep the frame and
  // glass on one surface so the rim tracks the taper without flickering.
  const glass: BodyRow[] = [
    [.19,.32,1.154,.977,.87],[.56,.509,1.232,.908,.72],
    [.92,.632,1.315,.828,.595],[1.32,.723,1.412,.799,.504],
    [1.82,.773,1.484,.781,.45],[2.15,.783,1.493,.756,.408],
    [2.61,.765,1.447,.726,.389],[3.06,.705,1.322,.699,.38],
    [3.55,.625,1.139,.671,.353],[4.02,.493,.943,.638,.325],
    [4.48,.32,.767,.589,.3],[4.98,.132,.55,.477,.281]
  ]
  surface(Region.Glass,glass.map(([z,w,top,sill,bottom]) =>
    Array.from({length:28},(_,i): Point => {
      const a = i*Math.PI/14, h = Math.cos(a)
      const rise = h>0 ? h*(1.18-.18*h)*(top-sill)*.865 : h*(sill-bottom)
      return [w*Math.sin(a),sill+rise,z,Math.sin(a),h]
    })))

  // Edge bevels catch the sky even when the camera looks along the wing.
  const profile = [[0,0],[.018,.252],[.218,.68],[.58,1],[.85,.88],[.982,.29],
    [1,0],[.984,-.26],[.79,-.67],[.33,-.59],[.024,-.16]] as const
  for (const side of [-1,1]) {
    function foil(region: Region, rows: FoilRow[], baseX = 0, cant = 0) {
      const c = Math.cos(cant), s = Math.sin(cant)
      surface(region,rows.map(([span,aft,fore,depth,rise]) =>
        profile.map(([t,h]): Point => {
          const height = depth*h+rise
          return [side*(baseX+span*c-height*s), span*s+height*c,
            aft+(fore-aft)*t,span,t]
        })),side < 0)
    }

    foil(Region.Wing,[
      [.74,-3.61,1.64,.43,.12],[1.44,-3.42,1.67,.413,.15],
      [1.85,-3.21,1.72,.359,.134],[2.38,-2.842,1.541,.265,.101],
      [2.74,-2.783,1.219,.229,.058],[4.94,-3.405,-.767,.12,-.149],
      [5.89,-3.68,-1.62,.086,-.197],[6.33,-3.48,-2.115,.068,-.129],
      [6.46,-3.364,-2.318,.045,-.069],[6.48,-3.331,-2.35,0,-.061]
    ])
    foil(Region.Tail,[
      [.76,-5.31,-3.22,.212,-.014],[1.39,-5.8,-3.32,.188,-.042],
      [2.08,-6.17,-3.35,.14,-.103],[3.48,-6.49,-4.91,.085,-.362],
      [3.98,-6.23,-5.48,.059,-.432],[4.01,-6.2,-5.519,0,-.441]
    ])
    foil(Region.Fin,[
      [.01,-5.22,-1.26,.357,0],[.41,-5.38,-1.8,.296,0],
      [.676,-5.35,-2.315,.168,0],[.95,-5.345,-2.91,.13,0],
      [2.48,-6.06,-4.56,.069,.139],[2.69,-5.89,-4.79,.058,.165],
      [2.71,-5.87,-4.822,0,.17]
    ],1.375,1.014)

    // Side fairings. Wrap the bevel back into a dark inset at the front
    // and carry the upper lip into the swept fin foot at the rear.
    const contour = [
      [-1,.05],[-.87,.515],[-.51,.836],[-.25,.983],[.21,1],[.52,.922],
      [.92,.58],[1,.456],[1,.34],[.863,-.105],[.668,-.71],
      [.54,-.865],[.23,-1],[-.38,-.91],[-.73,-.63],[-.89,-.39]
    ] as const
    // Offset the inset UVs into a separate band so the bevel retains its colour.
    // z, lateral centre, vertical centre, half extents, edge rake, inset
    const sides = [
      [-5.747,1.526,.125,0,0,0,0],[-5.644,1.523,.108,.165,.116,0,0],
      [-5.28,1.52,.119,.374,.272,0,0],[-4.41,1.49,.125,.529,.492,0,0],
      [-3.42,1.47,.11,.682,.639,0,0],[-2.37,1.432,.053,.78,.744,0,0],
      [-1.31,1.41,-.024,.81,.827,0,0],[-.34,1.39,-.088,.773,.896,0,0],
      [.59,1.36,-.042,.686,.869,0,0],[1.5,1.318,.02,.609,.642,.135,0],
      [2.215,1.27,.018,.536,.492,.341,0],[2.299,1.27,.018,.526,.476,.342,0],
      [2.335,1.27,.018,.426,.344,.276,1],[2.12,1.3,.018,.277,.301,.16,1],
      [2.03,1.3,.018,0,0,0,1]
    ] as const
    surface(Region.Fairing,sides.map(([z,c,y,w,h,rake,inset]) =>
      contour.map(([u,v]):Point => {
        // Narrow the inner lip against the hull without shifting the outer edge.
        const width = u<0 ? w*(1-.32*T.MathUtils.smoothstep(z,1.5,2.08)) : w
        return [side*(c+width*u),y+h*v,z+rake*(v-u*.32),u,v+inset*8]
      })
    ),side<0)
  }

  const rings: [number, number][] = [[-6.39,.604],[-6.4,.668],[-6.294,.711],[-5.94,.793],
    [-5.905,.788],[-5.88,.761],[-5.83,.763],[-5.78,.812],[-5.48,.859],[-5.44,.79]]
  surface(Region.Collar,rings.map(([z,r]) => Array.from({length:54},(_,i): Point => {
    const a = i*Math.PI/27
    const radius = r - (i%3===0 && z< -5.93 && r>.64 ? .022 : 0)
    return [radius*Math.sin(a),radius*Math.cos(a),z,i/54,0]
  })))

  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('part',new T.Float32BufferAttribute(regions,1))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export function createRacer(){
  const mesh=new T.Group()
  mesh.scale.z=lengthScale
  const shell=new T.Mesh(exterior(),racingFinish())
  shell.name='Exterior'
  mesh.add(shell)
  const heat={value:0}
  const time={value:0}
  const glow=new T.Mesh(new T.CircleGeometry(.65,64),new T.ShaderMaterial({
    side:T.DoubleSide, uniforms:{heat,time},
    vertexShader:`varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;uniform float heat,time;
      void main(){
        float d=length(q);
        float angle=atan(q.y,q.x);
        float shimmer=.97+.03*sin(time*29.+d*15.);
        float radial=.5+.5*cos(18.*angle);
        vec3 tint=mix(vec3(.965,.282,.045),vec3(.064,.42,1.),heat);
        vec3 core=mix(vec3(1.,.96,.71),vec3(.71,.96,1.),heat);
        float halo=exp(-abs(d-.69)*35.);
        float rim=exp(-abs(d-.887)*44.);
        vec3 c=mix(core,tint,smoothstep(.08,.61,d))*(1.-.9*smoothstep(.31,.71,d));
        c+=halo*(.28*core+.66*tint)+rim*tint*(.28+.78*radial);
        c+=radial*tint*.15*smoothstep(.2,.75,d);
        gl_FragColor=vec4(c*shimmer*(1.-smoothstep(.9,1.,d)),1.);
      }`
  }))
  glow.position.z=-6.38
  mesh.add(glow)
  // Project the plume onto a single bounded volume. Distance to the
  // centreline gives a soft edge even looking directly down the trail.
  const trail=new T.Mesh(new T.BoxGeometry(2.65,2.65,1).translate(0,0,-.5),
    new T.ShaderMaterial({
      transparent:true, depthWrite:false, blending:T.AdditiveBlending, uniforms:{heat,time},
      vertexShader:`
        varying vec3 eyePoint, origin, axis;
        void main(){
          origin=modelViewMatrix[3].xyz;
          axis=-modelViewMatrix[2].xyz;
          eyePoint=origin+mat3(modelViewMatrix)*position;
          gl_Position=projectionMatrix*vec4(eyePoint,1.);
        }`,
      fragmentShader:`
        varying vec3 eyePoint, origin, axis;
        uniform float time,heat;
        void main(){
          vec3 ray=normalize(eyePoint);
          vec3 a=origin-ray*dot(ray,origin);
          vec3 b=axis-ray*dot(ray,axis);
          float t=clamp(-dot(a,b)/max(.0001,dot(b,b)),0.,1.);
          vec3 delta=a+t*b;
          float r=length(delta);
          float wave=sin(44.*t-19.*time+delta.y*11.);
          float curl=sin(25.*t-14.*time+8.*delta.x);
          float pulse=.5+.5*cos(21.*t+.36*wave);
          float width=(.51+.065*pulse)*(1.-.72*t)+t*(.056*wave+.042*curl);
          float d=r/max(.08,width);
          float envelope=1.-smoothstep(.22,1.,t+.029*curl);
          float core=exp(-d*d*3.)*(.13+1.55*pulse*pulse);
          float shell=exp(-abs(d-.82)*6.);
          float haze=exp(-r*r*2.35)*(1.-smoothstep(1.,1.3,r));
          vec3 tint=mix(vec3(1.,.19,.025),vec3(.18,.29,1.),heat);
          vec3 hot=mix(vec3(1.,.64,.16),vec3(.26,.84,1.),heat);
          vec3 color=tint*(.6*haze+.57*shell+.66*exp(-d*d));
          color+=hot*core+mix(vec3(1.,.43,.06),vec3(.9,.84,1.),heat)*pow(max(0.,1.-d),3.);
          gl_FragColor=vec4(color,envelope*(.76+.09*heat));
        }`
    }))
  trail.position.z=-6.4
  mesh.add(trail)
  return {
    finish:shell.material, shell, mesh, position:mesh.position, displayPosition:mesh.position,
    orientation:mesh.quaternion, displayOrientation:mesh.quaternion,
    velocity:new T.Vector3(), status:'flying', engineState:{afterburnerActive:false},
    get speed(){return this.velocity.length()},
    animate(seconds:number,boosting=false,cruise=198){
      const dt=seconds-time.value
      const target=boosting?1:T.MathUtils.clamp((this.speed-cruise)/(cruise===198?84:cruise),0,1)*.5
      heat.value=dt<0||seconds===0?0:T.MathUtils.damp(heat.value,target,boosting?13:7,dt)
      time.value=seconds
      trail.scale.z=(3.05+heat.value*2.37)*(.98+.02*Math.sin(seconds*29))
    }
  }
}
