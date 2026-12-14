import { PerspectiveCamera } from 'three'

// Absolute positions in metres, never terrain-relative: the same view must
// show a changed ridge after a rebuild. Yaw 0 faces +Z; negative pitch looks down.
export const shots=[
  {seed:73,name:'Fjord launch',x:0,y:138,z:0,yaw:0,pitch:-6},
  {seed:73,name:'Low tide',x:120,y:38,z:1200,yaw:14,pitch:-2},
  {seed:73,name:'Cliff fold',x:800,y:210,z:2050,yaw:34,pitch:-4},
  {seed:73,name:'Inland lake',x:-12000,y:550,z:5000,yaw:170,pitch:-24},
  {seed:73,name:'Dry plain',x:5000,y:175,z:11000,yaw:35,pitch:-5},
  {seed:73,name:'Summit shelf',x:7500,y:6080,z:-9900,yaw:-130,pitch:-29},
  {seed:987654,name:'Mesa rim',x:-12000,y:1260,z:5000,yaw:185,pitch:-12},
  {seed:987654,name:'River bend',x:74000,y:570,z:-41000,yaw:34,pitch:-23},
  {seed:987654,name:'Alpine basin',x:-34000,y:3540,z:34000,yaw:50,pitch:-18},
  {seed:987654,name:'High overview',x:0,y:4000,z:0,yaw:-18,pitch:-48},
  {seed:987654,name:'Sand country',x:24000,y:350,z:-26000,yaw:-48,pitch:-12},
  {seed:987654,name:'Low orange',x:5000,y:240,z:11000,yaw:-110,pitch:-6},
  {seed:43819,name:'Lake crossing',x:-12000,y:95,z:5000,yaw:-5,pitch:-5},
  {seed:43819,name:'Wet lowland',x:-12000,y:380,z:3000,yaw:-10,pitch:-18},
  {seed:43819,name:'Foothills',x:32000,y:2480,z:-13000,yaw:94,pitch:-14},
  {seed:43819,name:'Cliff detail',x:24000,y:970,z:-26000,yaw:166,pitch:-16},
  {seed:43819,name:'Rolling hills',x:5000,y:830,z:11000,yaw:-65,pitch:-14},
  {seed:43819,name:'Eastern channel',x:74000,y:2700,z:-41000,yaw:-90,pitch:-43},
  {seed:3721,name:'Dry upland',x:32000,y:1130,z:-13000,yaw:48,pitch:-18},
  {seed:3721,name:'Lake rim',x:-12000,y:1120,z:3000,yaw:124,pitch:-25},
  {seed:3721,name:'Snow country',x:-12000,y:3650,z:5000,yaw:-134,pitch:-18},
  {seed:3721,name:'Coastal range',x:-34000,y:2630,z:34000,yaw:-32,pitch:-22},
  {seed:3721,name:'Far horizon',x:74000,y:730,z:-41000,yaw:120,pitch:-6},
  {seed:3721,name:'High desert',x:24000,y:4220,z:-26000,yaw:48,pitch:-58},
]

// Fixed survey for valley starts and high plates. The original inlet
// positions above are unchanged; several are now inside the new land.
export const archipelagoShots=[
  {seed:73,name:'Low rise',x:0,y:138,z:0,yaw:0,pitch:-6},
  {seed:73,name:'Ridge departure',x:0,y:1627,z:0,yaw:0,pitch:-6},
  {seed:73,name:'Broken shoulder',x:0,y:3140,z:3150,yaw:24,pitch:-7},
  {seed:73,name:'Inland cliffs',x:-12000,y:550,z:5000,yaw:170,pitch:-24},
  {seed:73,name:'Separation',x:0,y:12750,z:6000,yaw:-20,pitch:-27},
  {seed:73,name:'Red basin',x:-18000,y:51700,z:11500,yaw:-15,pitch:-34},
  {seed:987654,name:'Beach run',x:0,y:138,z:0,yaw:0,pitch:-6},
  {seed:987654,name:'Sand bar',x:74000,y:570,z:-41000,yaw:34,pitch:-23},
  {seed:987654,name:'Coast shelf',x:0,y:3750,z:7000,yaw:-28,pitch:-21},
  {seed:987654,name:'Coastal overview',x:0,y:4000,z:0,yaw:-18,pitch:-48},
  {seed:987654,name:'High crater',x:64890,y:53100,z:1040,yaw:0,pitch:-65},
  {seed:987654,name:'Tall pass',x:24000,y:141000,z:-33000,yaw:3,pitch:-52},
  {seed:43819,name:'Green departure',x:0,y:1877,z:0,yaw:0,pitch:-6},
  {seed:43819,name:'Crossing',x:0,y:5000,z:3850,yaw:10,pitch:-8},
  {seed:43819,name:'Shoulder',x:32000,y:2480,z:-13000,yaw:94,pitch:-14},
  {seed:43819,name:'Upper snowfields',x:0,y:20800,z:4000,yaw:30,pitch:-34},
  {seed:43819,name:'High massif',x:-250190,y:167000,z:-13170,yaw:0,pitch:-33},
  {seed:43819,name:'Summit',x:-250190,y:175000,z:-3670,yaw:0,pitch:-53},
  {seed:3721,name:'High corridor',x:0,y:12878,z:0,yaw:0,pitch:-6},
  {seed:3721,name:'Lagoon',x:-12000,y:1120,z:3000,yaw:124,pitch:-25},
  {seed:3721,name:'Open bay',x:-12000,y:3650,z:5000,yaw:-134,pitch:-18},
  {seed:3721,name:'Channel',x:-34000,y:2630,z:34000,yaw:-32,pitch:-22},
  {seed:3721,name:'Horizon',x:74000,y:730,z:-41000,yaw:120,pitch:-6},
  {seed:3721,name:'Over the pass',x:0,y:27200,z:5500,yaw:-24,pitch:-32},
]

// Verify each centre ray against the named climate in the new field.
export const regionShots=[
  {seed:987654,name:'Deep ocean',x:-75959,y:495,z:-37644,yaw:345,pitch:-17},
  {seed:3721,name:'Shallows',x:-34981,y:342,z:37729,yaw:45,pitch:-17},
  {seed:987654,name:'Beach',x:81427,y:301,z:-31979,yaw:30,pitch:-21},
  {seed:43819,name:'Meadow',x:-77927,y:1039,z:-34291,yaw:240,pitch:-20},
  {seed:987654,name:'Forest',x:-24396,y:1600,z:88206,yaw:345,pitch:-20},
  {seed:43819,name:'Jungle',x:-33998,y:1655,z:83008,yaw:255,pitch:-20},
  {seed:987654,name:'Savanna',x:91540,y:1024,z:-90776,yaw:345,pitch:-20},
  {seed:987654,name:'Dunes',x:89833,y:496,z:-4925,yaw:0,pitch:-20},
  {seed:73,name:'Badlands',x:58338,y:1945,z:25017,yaw:60,pitch:-20},
  {seed:73,name:'Tundra',x:-18093,y:2791,z:-58201,yaw:255,pitch:-20},
  {seed:73,name:'Taiga',x:39585,y:1597,z:-75801,yaw:165,pitch:-20},
  {seed:987654,name:'Alpine',x:78837,y:3982,z:34833,yaw:345,pitch:-29},
  {seed:73,name:'Glacier',x:24404,y:6538,z:-78695,yaw:105,pitch:-20},
  {seed:987654,name:'Volcanic',x:64890,y:51400,z:2570,yaw:0,pitch:-72},
  {seed:987654,name:'Wetland',x:57821,y:733,z:-12397,yaw:15,pitch:-20},
]

export function terrainShot(id:string|null,archipelago=false,regions=false){
  const catalog=archipelago ? (regions ? regionShots : archipelagoShots) : shots
  const n=Number(id)
  if(!Number.isInteger(n)||n<1||n>catalog.length)return null
  const shot=catalog[n-1]!
  return {
    ...shot, id:n,
    camera(aspect:number,far:number){
      const camera=new PerspectiveCamera(60,aspect,1,far)
      const {x,y,z}=shot
      const yaw=shot.yaw*Math.PI/180, pitch=shot.pitch*Math.PI/180
      camera.position.set(x,y,z)
      camera.lookAt(x+Math.sin(yaw)*Math.cos(pitch),y+Math.sin(pitch),z+Math.cos(yaw)*Math.cos(pitch))
      return camera
    }
  }
}
