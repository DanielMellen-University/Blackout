export interface FlightTone {
  motor:number
  harmonic:number
  rush:number
  motorGain:number
  airGain:number
  filter:number
}

const clamp=(x:number)=>Math.max(0,Math.min(1,x))

/** A fictional turbine bed, blended by speed, boost and the cockpit. */
export function flightTone(speed:number,boost:boolean,inside:boolean):FlightTone{
  const mach=clamp(Number.isFinite(speed)?speed/3000:0)
  const thrust=Math.sqrt(mach),burn=boost ? .23 : 0
  return {
    motor:53+123*thrust+burn*94,
    harmonic:94+171*thrust+burn*121,
    rush:(290+920*mach+burn*1880)*(inside ? .71 : 1),
    motorGain:.105+.054*thrust+burn*.13,
    airGain:(.053+.17*mach+burn*.29)*(inside ? .55 : 1),
    filter:inside?1350:2860
  }
}

export function createFlightMixer(context:BaseAudioContext){
  const master=context.createGain()
  master.gain.value=0
  master.connect(context.destination)

  const cockpit=context.createBiquadFilter()
  cockpit.type='lowpass'
  cockpit.Q.value=.3
  cockpit.frequency.value=2860
  cockpit.connect(master)

  const engine=context.createGain()
  engine.gain.value=.11
  engine.connect(cockpit)
  const motor=context.createOscillator(),blade=context.createOscillator()
  motor.type='triangle';motor.frequency.value=110
  blade.type='sine';blade.frequency.value=181
  const overtone=context.createGain()
  overtone.gain.value=.145
  motor.connect(engine)
  blade.connect(overtone)
  overtone.connect(engine)
  motor.start();blade.start()

  const air=context.createBufferSource(),samples=context.createBuffer(1,2*context.sampleRate,context.sampleRate)
  const data=samples.getChannelData(0)
  let seed=0x84e52731,brown=0
  for(let i=0;i<data.length;i++){
    seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5
    const white=(seed>>>0)/2147483648-1
    brown=brown*.88+white*.12
    data[i]=(white*.69+brown*.57)*Math.min(1,i/128,(data.length-1-i)/128)
  }
  air.buffer=samples
  air.loop=true
  const band=context.createBiquadFilter(),wind=context.createGain()
  band.type='bandpass';band.frequency.value=610;band.Q.value=.64
  wind.gain.value=.085
  air.connect(band);band.connect(wind);wind.connect(cockpit);air.start()

  function note(speed:number,boost:boolean,inside:boolean,at=context.currentTime){
    const p=flightTone(speed,boost,inside)
    motor.frequency.setTargetAtTime(p.motor,at,.13)
    blade.frequency.setTargetAtTime(p.harmonic,at,.14)
    band.frequency.setTargetAtTime(p.rush,at,.19)
    engine.gain.setTargetAtTime(p.motorGain,at,.12)
    wind.gain.setTargetAtTime(p.airGain,at,.18)
    cockpit.frequency.setTargetAtTime(p.filter,at,.2)
  }
  function audible(on:boolean,at=context.currentTime){
    master.gain.setTargetAtTime(on ? .61 : 0,at,on ? .115 : .045)
  }
  return {note,audible}
}

// Nothing is allocated until a player who enabled sound actually flies.
// Autoplay refusal leaves the game playable and does not break the HUD.
export function flightSound(button:HTMLButtonElement){
  const key='blackout.sound.v1'
  let enabled=false
  try{enabled=localStorage.getItem(key)==='on'}catch{}
  let context:AudioContext|undefined,mixer:ReturnType<typeof createFlightMixer>|undefined
  let flying=false,sleep:number|undefined,nextTone=0
  function caption(){
    button.setAttribute('aria-pressed',String(enabled))
    button.textContent=enabled?'Engine & wind · On':'Engine & wind · Off'
  }
  function mute(){
    mixer?.audible(false)
    if(sleep!==undefined)window.clearTimeout(sleep)
    if(context&&context.state==='running'){
      sleep=window.setTimeout(()=>{
        sleep=undefined
        if(!enabled||!flying)void context?.suspend().catch(()=>{})
      },240)
    }
  }
  function arm(){
    if(!enabled||!flying)return
    if(sleep!==undefined){window.clearTimeout(sleep);sleep=undefined}
    try{
      context??=new AudioContext()
      mixer??=createFlightMixer(context)
      nextTone=0
      void context.resume().then(()=>{
        // A pause or mute can happen before the browser has opened the
        // audio graph. Shut it back down then, not while it is still pending.
        if(enabled&&flying)mixer?.audible(true)
        else mute()
      }).catch(()=>{})
    }catch{
      enabled=false
      caption()
    }
  }
  function toggle(){
    enabled=!enabled
    try{localStorage.setItem(key,enabled?'on':'off')}catch{}
    caption()
    if(enabled)arm()
    else mute()
  }
  button.addEventListener('click',toggle)
  caption()
  return {
    enter(){flying=true;arm()},
    leave(){flying=false;mute()},
    toggle,
    update(speed:number,boost:boolean,inside:boolean){
      if(!enabled||!flying||context?.state!=='running'||context.currentTime<nextTone)return
      nextTone=context.currentTime+1/30
      mixer?.note(speed,boost,inside)
    }
  }
}
