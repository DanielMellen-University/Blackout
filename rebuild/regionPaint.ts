import { Vector3, Vector4 } from 'three'
import { region } from './regions'
import { reliefTile } from './rockGrain'

// Each ramp is displayed in sRGB. The same light and cool shadow tones
// are applied to every region after the ramps have been blended.
//               dark     light    sand red rock ice    basalt bog canopy snowline (m)
type Paint=[number,number,number,number,number,number,number,number,number,number]
const shoreline:Paint=[0xdcb477,0xffe8ad, 0,0,0,0, 0,0,0,2200]
const palette:Record<keyof typeof region,Paint>={
  ocean:shoreline, shoal:shoreline, beach:shoreline,
  meadow:      [0x335340,0x9eac59, 0,0,0,0, 0,0,0,2070],
  forest:      [0x133835,0x5c8241, 0,0,0,0, 0,0,1,1940],
  jungle:      [0x0a4938,0x559546, 0,0,0,0, 0,0,1,2960],
  savanna:     [0x6f7342,0xceac5b, 0,0,0,0, 0,0,0,2600],
  dunes:       [0xd08b4c,0xf5ce85, 1,0,0,0, 0,0,0,2910],
  badlands:    [0xa64029,0xf49d58, 0,1,0,0, 0,0,0,2510],
  tundra:      [0x747f64,0xb0b9a0, 0,0,0,0, 0,0,0,1070],
  taiga:       [0x143f34,0x538174, 0,0,0,0, 0,0,.78,1250],
  alpine:      [0x384b46,0x96a171, 0,0,1,0, 0,0,0,1600],
  glacier:     [0x81bcda,0xdbecfa, 0,0,1,1, 0,0,0,1030],
  volcanic:    [0x262537,0x685654, 0,0,0,0, 1,0,0,3140],
  wetland:     [0x336c68,0x84a55e, 0,0,0,0, 0,1,0,1760]
}
const toRgb=(hex:number)=>new Vector3(hex>>>16,(hex>>8)&255,hex&255).divideScalar(255)
const ramps:Paint[]=[]
for(const key of Object.keys(region) as (keyof typeof region)[])ramps[region[key]]=palette[key]
export const paintUniforms={
  reliefMap:{value:reliefTile()},
  deepTint:{value:ramps.map(row=>toRgb(row[0]))},
  brightTint:{value:ramps.map(row=>toRgb(row[1]))},
  mineral:{value:ramps.map(row=>new Vector4(row[2],row[3],row[4],row[5]))},
  habitat:{value:ramps.map(row=>new Vector4(row[6],row[7],row[8],row[9]))}
}

const varyings=`
#if defined(GRID) && !defined(RIVER)
  varying vec3 lowTint, highTint;
  varying vec4 rockMix, ecoMix;
  varying float vent;
#endif
`
export const paintFragment=varyings
export const paintVertex=varyings+`
#if defined(GRID) && !defined(RIVER)
  uniform vec3 deepTint[${ramps.length}], brightTint[${ramps.length}];
  uniform vec4 mineral[${ramps.length}], habitat[${ramps.length}];
  void addPaint(int id,float w){
    lowTint+=deepTint[id]*w;
    highTint+=brightTint[id]*w;
    rockMix+=mineral[id]*w;
    ecoMix+=habitat[id]*w;
  }
  void mixPaint(float zone,float strength){
    if(zone<0.)vent+=strength;
    int code=int(abs(zone));
    int a=(code>>12)&63, b=(code>>18)&63;
    addPaint(code&15,strength*float(a)/63.);
    addPaint((code>>4)&15,strength*float(b)/63.);
    addPaint((code>>8)&15,strength*float(63-a-b)/63.);
  }
  void paintRegions(vec2 zones,float blend){
    vent=0.;
    lowTint=vec3(0.);highTint=vec3(0.);
    rockMix=vec4(0.);ecoMix=vec4(0.);
    mixPaint(zones.x,1.-blend);
    mixPaint(zones.y,blend);
  }
#endif
`
