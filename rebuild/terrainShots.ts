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

// V2 has different land at the old poses, including two cameras buried
// underground. Keep the shared low/hi comparisons and give the new field its
// own fixed survey. Never lift a failing pose to follow a changed surface.
export const archipelagoShots=[
  {seed:73,name:'Coastal departure',x:0,y:138,z:0,yaw:0,pitch:-6},
  {seed:73,name:'Tidal flat',x:120,y:38,z:1200,yaw:14,pitch:-2},
  {seed:73,name:'Headland',x:-750,y:475,z:500,yaw:-30,pitch:-9},
  {seed:73,name:'Snow coast',x:8000,y:2620,z:-80000,yaw:80,pitch:-15},
  {seed:73,name:'Southern plain',x:5000,y:175,z:11000,yaw:35,pitch:-5},
  {seed:73,name:'Ice saddle',x:-66000,y:4490,z:-56000,yaw:58,pitch:-23},
  {seed:987654,name:'Western bluffs',x:0,y:172,z:0,yaw:21,pitch:-3},
  {seed:987654,name:'Blue pass',x:78000,y:635,z:1000,yaw:-20,pitch:-5},
  {seed:987654,name:'Alpine basin',x:-34000,y:3540,z:34000,yaw:50,pitch:-18},
  {seed:987654,name:'High overview',x:0,y:4000,z:0,yaw:-18,pitch:-48},
  {seed:987654,name:'Canyon',x:84000,y:1470,z:84000,yaw:-90,pitch:-14},
  {seed:987654,name:'Dry plain',x:5000,y:240,z:11000,yaw:-110,pitch:-6},
  {seed:43819,name:'Island chain',x:0,y:290,z:0,yaw:-8,pitch:-15},
  {seed:43819,name:'Coastal range',x:-9000,y:1525,z:42000,yaw:101,pitch:-14},
  {seed:43819,name:'Oxide ridge',x:-48000,y:1720,z:86000,yaw:69,pitch:-24},
  {seed:43819,name:'Green uplands',x:24000,y:970,z:-26000,yaw:166,pitch:-16},
  {seed:43819,name:'Sandy bay',x:5000,y:830,z:11000,yaw:-65,pitch:-14},
  {seed:43819,name:'Coastal gap',x:42000,y:1580,z:-13000,yaw:-15,pitch:-5},
  {seed:3721,name:'Snow-line approach',x:0,y:138,z:0,yaw:6,pitch:-4},
  {seed:3721,name:'White shore',x:-49000,y:1200,z:-66000,yaw:96,pitch:-12},
  {seed:3721,name:'Cold divide',x:17000,y:4620,z:-63000,yaw:-134,pitch:-24},
  {seed:3721,name:'Wide basin',x:-34000,y:2630,z:34000,yaw:-32,pitch:-22},
  {seed:3721,name:'Sand bars',x:-17000,y:920,z:-75000,yaw:32,pitch:-15},
  {seed:3721,name:'Warm promontory',x:24000,y:4220,z:-26000,yaw:125,pitch:-19},
]

// Supplement the 24 fixed regression views; never move those cameras to
// chase a new feature. These poses look at the fifteen climate regions.
export const regionShots=[
  {seed:987654,name:'Deep ocean',x:-70480,y:480,z:93600,yaw:-90,pitch:-20},
  {seed:43819,name:'Shallows',x:-96060,y:580,z:-72197,yaw:30,pitch:-22},
  {seed:73,name:'Beach',x:39060,y:290,z:19597,yaw:-150,pitch:-18},
  {seed:3721,name:'Meadow',x:-52360,y:578,z:-91200,yaw:90,pitch:-18},
  {seed:3721,name:'Forest',x:-93020,y:1318,z:88542,yaw:-30,pitch:-20},
  {seed:73,name:'Jungle',x:-68880,y:1622,z:-50342,yaw:310,pitch:-14},
  {seed:3721,name:'Savanna',x:-88620,y:653,z:18142,yaw:-30,pitch:-20},
  {seed:987654,name:'Dunes',x:93220,y:427,z:94258,yaw:150,pitch:-17},
  {seed:73,name:'Badlands',x:29420,y:2193,z:11542,yaw:30,pitch:-29},
  {seed:73,name:'Tundra',x:-79820,y:461,z:45858,yaw:-150,pitch:-21},
  {seed:73,name:'Taiga',x:28360,y:682,z:-89000,yaw:-90,pitch:-20},
  {seed:3721,name:'Alpine',x:-92040,y:3664,z:-8345,yaw:150,pitch:-22},
  {seed:73,name:'Glacier',x:14240,y:2640,z:-88855,yaw:-30,pitch:-23},
  {seed:43819,name:'Volcanic',x:55698,y:3800,z:-106531,yaw:17,pitch:-48},
  {seed:987654,name:'Wetland',x:-27780,y:291,z:-96258,yaw:30,pitch:-18},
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
