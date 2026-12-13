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

  // A raised spine falls away into a shallow shelf, then a hard bevel
  // along either side. Round off the section as it meets the rear collar.
  const outline = [
    [0,1],[.18,.965],[.29,.87],[.4,.64],[.48,.49],[.57,.44],[.76,.415],
    [.83,.39],[.96,.17],[1,.04],[1,-.03],[.91,-.22],[.87,-.62],
    [.84,-.69],[.55,-.91],[.4,-.96],[0,-1]
  ] as const
  const body: BodyRow[] = [
    [-5.52,.825,.825,0,-.825],[-5.15,.96,.9,.01,-.84],[-4.73,1.32,.94,.05,-.86],
    [-4.28,1.66,.97,.09,-.89],[-3.65,1.92,1,.11,-.91],[-2.8,2.06,1.04,.13,-.94],
    [-1.4,2.14,1.09,.14,-.96],[.1,2.1,1.13,.14,-.95],[1.16,1.91,1.1,.14,-.86],
    [2.15,1.65,.99,.14,-.77],[2.72,1.36,.92,.12,-.69],[3.35,1.04,.82,.08,-.63],
    [4.04,.86,.69,.02,-.58],[4.8,.73,.51,-.05,-.49],[5.55,.58,.32,-.12,-.42],
    [6.61,.33,.05,-.22,-.36],[7.54,.022,-.302,-.31,-.324],[7.56,0,-.31,-.31,-.31]
  ]
  surface(Region.Hull, body.map(([z,w,top,rim,bottom]) => {
    const round = T.MathUtils.smoothstep(-z,3.7,5.48)
    const bow = T.MathUtils.smoothstep(z,1.6,4.1)
    const half = outline.map(([u,v]): Point => {
      const angle = Math.atan2(u,v)
      const x = T.MathUtils.lerp(u,Math.sin(angle),round)
      const crown = v > 0 ? Math.sqrt(1-u*u)*.72 + .28*v : v
      const h = T.MathUtils.lerp(T.MathUtils.lerp(v,crown,bow),Math.cos(angle),round)
      return [w*x,rim+h*(h>0 ? top-rim : rim-bottom),z,x,h]
    })
    return half.concat(half.slice(1,-1).reverse().map(([x,y,z,u,v]) => [-x,y,z,u,v] as Point))
  }))

  // The glass wraps under the sill so the underside is hidden by the hull.
  const glass: BodyRow[] = [
    [-.48,.22,1.02,.86,.7],[.18,.5,1.2,.85,.64],[.86,.65,1.41,.81,.58],
    [1.65,.718,1.559,.79,.54],[2.25,.73,1.623,.765,.46],[2.79,.711,1.593,.735,.42],
    [3.19,.675,1.506,.69,.42],[3.68,.598,1.336,.625,.4],[4.19,.495,1.08,.564,.32],
    [4.73,.321,.683,.49,.27],[5.12,.07,.39,.35,.26]
  ]
  surface(Region.Glass,glass.map(([z,w,top,sill,bottom]) =>
    Array.from({length:40},(_,i): Point => {
      const a = i*Math.PI/20, h = Math.cos(a)
      return [w*Math.sin(a),sill+h*(h>0 ? top-sill : sill-bottom),z,Math.sin(a),h]
    })))

  // A faceted section with a narrow bevel on the leading and trailing edges.
  const profile = [[0,0],[.014,.24],[.24,.66],[.64,1],[.83,.92],[.97,.36],
    [1,0],[.978,-.38],[.73,-.73],[.24,-.55],[.012,-.18]] as const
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
      [.72,-3.52,3.82,.38,.07],[1.59,-3.38,2.52,.361,.12],
      [2.26,-3.12,1.73,.226,.13],[2.62,-3.02,1.39,.174,.12],
      [5.76,-3.64,-1.79,.07,.075],[6.06,-3.68,-2.09,.055,.08],
      [6.09,-3.655,-2.12,0,.08]
    ])
    foil(Region.Tail,[
      [.72,-5.1,-2.96,.17,-.056],[1.66,-5.58,-3.24,.131,-.096],
      [3.6,-6.18,-4.83,.063,-.24],[3.75,-6.14,-5.02,.05,-.25],
      [3.77,-6.11,-5.05,0,-.25]
    ])
    foil(Region.Fin,[
      [0,-4.94,-.96,.187,0],[.52,-5.09,-1.71,.186,0],
      [.88,-5.04,-2.3,.125,0],[2.52,-5.48,-4.11,.064,0],
      [2.6,-5.43,-4.19,.055,0],[2.62,-5.41,-4.22,0,0]
    ],1.14,1.098)

    // Raised side rails run into the two fin roots.
    const rails: BodyRow[] = [
      [-5.28,0,.022,.022,.022],[-5.195,.164,.173,.045,-.106],[-5.04,.205,.24,.045,-.15],
      [-4.54,.365,.41,.08,-.16],[-3.5,.488,.625,.17,-.25],
      [-2,.49,.739,.23,-.24],[-.52,.447,.78,.27,-.21],
      [.95,.37,.719,.24,-.18],[2.05,.244,.582,.24,-.14],[2.94,0,.24,.24,.24]
    ]
    surface(Region.Rail,rails.map(([z,w,top,mid,low]) =>
      Array.from({length:20},(_,i): Point => {
        const a = i*Math.PI/10, h = Math.cos(a)
        const center = 1.39 - .117*Math.max(0,z+1.1) - .043*Math.max(0,-z-3)
        return [side*(center+w*Math.sin(a)),mid+h*(h>0 ? top-mid : mid-low),z,Math.sin(a),h]
      })),side < 0)
  }

  const rings: [number, number][] = [[-6.335,.61],[-6.34,.663],[-6.3,.714],[-5.88,.843],[-5.81,.84],
    [-5.8,.799],[-5.75,.8],[-5.72,.852],[-5.36,.873],[-5.32,.814]]
  surface(Region.Collar, rings.map(([z,r]) => Array.from({length:72},(_,i): Point => {
    const a = i*Math.PI/36
    const radius = r - (i%3===0 && z< -5.82 && r>.64 ? .026 : 0)
    return [radius*Math.sin(a),radius*Math.cos(a),z,i/72,0]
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
        float radial=.5+.5*cos(24.*angle);
        vec3 tint=mix(vec3(1.,.271,.035),vec3(.064,.42,1.),heat);
        vec3 core=mix(vec3(1.,.96,.71),vec3(.71,.96,1.),heat);
        float halo=exp(-abs(d-.71)*29.);
        float rim=exp(-abs(d-.887)*44.);
        vec3 c=mix(core,tint,smoothstep(.08,.61,d))*(1.-.84*smoothstep(.47,.77,d));
        c+=halo*(.45*core+.9*tint)+rim*tint*(.28+.78*radial);
        c+=radial*tint*.26*smoothstep(.2,.75,d);
        gl_FragColor=vec4(c*shimmer*(1.-smoothstep(.9,1.,d)),1.);
      }`
  }))
  glow.position.z=-6.33
  mesh.add(glow)
  const trail=new T.Mesh(new T.CylinderGeometry(.59,.018,1,32,1,true).translate(0,-.5,0).rotateX(Math.PI/2),
    new T.ShaderMaterial({
      transparent:true, depthWrite:false, blending:T.AdditiveBlending, uniforms:{heat,time},
      vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 q;uniform float heat,time;
        void main(){
          float light=.32+.105*sin(q.y*28.+time*32.);
          vec3 c=mix(vec3(1.,.32,.04),vec3(.12,.56,1.),heat);
          gl_FragColor=vec4(c,light*q.y*q.y);
        }`
    }))
  trail.position.z=-6.34
  mesh.add(trail)
  return {
    mesh, position:mesh.position, displayPosition:mesh.position,
    orientation:mesh.quaternion, displayOrientation:mesh.quaternion,
    velocity:new T.Vector3(), status:'flying', engineState:{afterburnerActive:false},
    get speed(){return this.velocity.length()},
    animate(seconds:number){
      heat.value=T.MathUtils.clamp((this.speed-198)/84,0,1)
      time.value=seconds
      trail.scale.z=(.86+heat.value*2.25)*(.96+.04*Math.sin(seconds*37))
    }
  }
}
