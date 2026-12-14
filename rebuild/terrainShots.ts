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
  {seed:73,name:'Valley departure',x:0,y:138,z:0,yaw:0,pitch:-6},
  {seed:73,name:'Pasture skim',x:0,y:138,z:2360,yaw:4,pitch:-7},
  {seed:73,name:'Meadow flank',x:-750,y:475,z:500,yaw:-30,pitch:-9},
  {seed:73,name:'Eastern ice rise',x:78500,y:17129,z:77000,yaw:0,pitch:-21},
  {seed:73,name:'High desert',x:-81528,y:3140,z:-73587,yaw:300,pitch:-21},
  {seed:73,name:'Northern glacier',x:-81810,y:6500,z:-14640,yaw:-19,pitch:-28},
  {seed:987654,name:'Golden foothills',x:0,y:172,z:0,yaw:21,pitch:-3},
  {seed:987654,name:'Tundra pass',x:78000,y:635,z:1000,yaw:-20,pitch:-5},
  {seed:987654,name:'Alpine basin',x:-34000,y:3540,z:34000,yaw:50,pitch:-18},
  {seed:987654,name:'High overview',x:0,y:4000,z:0,yaw:-18,pitch:-48},
  {seed:987654,name:'Flood plain',x:84000,y:1470,z:84000,yaw:-90,pitch:-14},
  {seed:987654,name:'Crown range',x:-55500,y:31699,z:-43000,yaw:0,pitch:-21},
  {seed:43819,name:'Sandstone approach',x:0,y:290,z:0,yaw:-8,pitch:-15},
  {seed:43819,name:'Forest foothills',x:-9000,y:1525,z:42000,yaw:101,pitch:-14},
  {seed:43819,name:'Ocean shelf',x:8258,y:1380,z:-88860,yaw:30,pitch:-21},
  {seed:43819,name:'Green uplands',x:24000,y:970,z:-26000,yaw:166,pitch:-16},
  {seed:43819,name:'Sand valley',x:5000,y:830,z:11000,yaw:-65,pitch:-14},
  {seed:43819,name:'Coastal gap',x:42000,y:1580,z:-13000,yaw:-15,pitch:-5},
  {seed:3721,name:'Divided valley',x:0,y:138,z:0,yaw:6,pitch:-4},
  {seed:3721,name:'Shallows',x:-29535,y:445,z:-68636,yaw:45,pitch:-17},
  {seed:3721,name:'Rolling plain',x:17000,y:4620,z:-63000,yaw:-134,pitch:-24},
  {seed:3721,name:'Wide basin',x:-34000,y:2630,z:34000,yaw:-32,pitch:-22},
  {seed:3721,name:'Dune pass',x:-17000,y:920,z:-75000,yaw:32,pitch:-15},
  {seed:3721,name:'Northern plateau',x:24000,y:4220,z:-26000,yaw:125,pitch:-19},
]

// Verify each centre ray against the named climate in the new field.
export const regionShots=[
  {seed:43819,name:'Deep ocean',x:8258,y:495,z:-88860,yaw:30,pitch:-17},
  {seed:3721,name:'Shallows',x:-29535,y:342,z:-68636,yaw:45,pitch:-17},
  {seed:73,name:'Beach',x:-36775,y:301,z:37661,yaw:0,pitch:-21},
  {seed:3721,name:'Meadow',x:23894,y:739,z:15131,yaw:90,pitch:-20},
  {seed:43819,name:'Forest',x:-19351,y:1884,z:56197,yaw:150,pitch:-20},
  {seed:43819,name:'Jungle',x:29190,y:1612,z:-90369,yaw:105,pitch:-20},
  {seed:3721,name:'Savanna',x:-43293,y:977,z:92060,yaw:195,pitch:-20},
  {seed:43819,name:'Dunes',x:-772,y:521,z:5655,yaw:210,pitch:-20},
  {seed:73,name:'Badlands',x:-81528,y:2566,z:-73587,yaw:300,pitch:-20},
  {seed:43819,name:'Tundra',x:-43335,y:1267,z:-46716,yaw:300,pitch:-20},
  {seed:3721,name:'Taiga',x:-8231,y:1667,z:-92170,yaw:195,pitch:-20},
  {seed:73,name:'Alpine',x:83993,y:3506,z:64887,yaw:135,pitch:-29},
  {seed:73,name:'Glacier',x:-81810,y:5850,z:-12640,yaw:330,pitch:-20},
  {seed:987654,name:'Volcanic',x:-15100,y:7560,z:31440,yaw:0,pitch:-52},
  {seed:73,name:'Wetland',x:-48791,y:737,z:55683,yaw:285,pitch:-20},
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
