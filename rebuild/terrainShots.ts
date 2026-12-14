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
  {seed:73,name:'Crown approach',x:84470,y:168900,z:-112530,yaw:0,pitch:-14},
  {seed:73,name:'Valley mouth',x:0,y:1599,z:0,yaw:0,pitch:-6},
  {seed:73,name:'High plateau',x:95500,y:169840,z:-86900,yaw:-93,pitch:-29},
  {seed:73,name:'Southern ledges',x:-12000,y:550,z:5000,yaw:170,pitch:-24},
  {seed:73,name:'Low crossing',x:5000,y:175,z:11000,yaw:35,pitch:-5},
  {seed:73,name:'Above the shore',x:7500,y:6080,z:-9900,yaw:-130,pitch:-29},
  {seed:987654,name:'Beach pass',x:0,y:138,z:0,yaw:0,pitch:-6},
  {seed:987654,name:'Sea outlet',x:74000,y:570,z:-41000,yaw:34,pitch:-23},
  {seed:987654,name:'Tropical wall',x:48239,y:1136,z:-93475,yaw:0,pitch:-20},
  {seed:987654,name:'Shore survey',x:0,y:4000,z:0,yaw:-18,pitch:-48},
  {seed:987654,name:'Sunlit basin',x:24000,y:350,z:-26000,yaw:-48,pitch:-12},
  {seed:987654,name:'Tidal approach',x:5000,y:240,z:11000,yaw:-110,pitch:-6},
  {seed:43819,name:'Plateau pass',x:0,y:3695,z:0,yaw:0,pitch:-6},
  {seed:43819,name:'Windward beach',x:-16377,y:301,z:-79116,yaw:105,pitch:-21},
  {seed:43819,name:'Northern folds',x:-23677,y:2249,z:-83276,yaw:300,pitch:-20},
  {seed:43819,name:'Boreal divide',x:-68435,y:1614,z:38477,yaw:135,pitch:-20},
  {seed:43819,name:'The far side',x:0,y:9300,z:6500,yaw:14,pitch:-17},
  {seed:43819,name:'Western inlet',x:74000,y:2700,z:-41000,yaw:-90,pitch:-43},
  {seed:3721,name:'Snow chute',x:0,y:6160,z:0,yaw:0,pitch:-6},
  {seed:3721,name:'Shoulder traverse',x:0,y:8100,z:6400,yaw:25,pitch:-22},
  {seed:3721,name:'Woodland foothills',x:-18389,y:1777,z:40745,yaw:150,pitch:-20},
  {seed:3721,name:'Turquoise rim',x:36107,y:342,z:-70343,yaw:180,pitch:-17},
  {seed:3721,name:'Far horizon',x:74000,y:730,z:-41000,yaw:120,pitch:-6},
  {seed:3721,name:'Eastern basin',x:24000,y:4220,z:-26000,yaw:48,pitch:-58},
]

// Verify each centre ray against the named climate in the new field.
export const regionShots=[
  {seed:43819,name:'Deep ocean',x:-20302,y:495,z:81532,yaw:165,pitch:-17},
  {seed:3721,name:'Shallows',x:36107,y:342,z:-70343,yaw:180,pitch:-17},
  {seed:43819,name:'Beach',x:-16377,y:301,z:-79116,yaw:105,pitch:-21},
  {seed:43819,name:'Meadow',x:44246,y:708,z:8028,yaw:135,pitch:-20},
  {seed:3721,name:'Forest',x:-18389,y:1777,z:40745,yaw:150,pitch:-20},
  {seed:987654,name:'Jungle',x:48239,y:1136,z:-93475,yaw:0,pitch:-20},
  {seed:987654,name:'Savanna',x:62394,y:827,z:-37973,yaw:240,pitch:-20},
  {seed:987654,name:'Dunes',x:57368,y:495,z:43784,yaw:165,pitch:-20},
  {seed:73,name:'Badlands',x:57269,y:2350,z:-90191,yaw:45,pitch:-20},
  {seed:43819,name:'Tundra',x:-23677,y:2249,z:-83276,yaw:300,pitch:-20},
  {seed:43819,name:'Taiga',x:-68435,y:1614,z:38477,yaw:135,pitch:-20},
  {seed:73,name:'Alpine',x:74913,y:3023,z:-12622,yaw:270,pitch:-29},
  {seed:73,name:'Glacier',x:-53114,y:5640,z:-27136,yaw:90,pitch:-20},
  {seed:987654,name:'Volcanic',x:-55131,y:6892,z:172909,yaw:0,pitch:-70},
  {seed:987654,name:'Wetland',x:41943,y:726,z:-4794,yaw:60,pitch:-20},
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
