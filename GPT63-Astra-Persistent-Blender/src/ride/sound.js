import {dolphinPasses} from '../world/leaps.js'
import score from '../../assets/sound/thermal.mp3'
import stems from '../../assets/sound/ambience.mp3'
import cues from '../../assets/sound/cues.json'
import {clamp,ease} from './rail.js'
import {mixFlights,featherBeat,landing,stationReturn,waterImpact} from './acoustics.js'

// The score can stream independently of the short, sample-accurate cues.
// All files are inline. No network fetch and no AudioContext before a gesture.
export function makeSound(onChange,rail){
  const splashes=dolphinPasses(rail).flatMap(p=>p.contacts)
  let enabled=false,music=true,held=false,context,buffer,loading,master,song
  let spin,wind,surf,propellers,returnGain,lastS=-1,lastTime=0,lastBell=-100
  const mix=mixFlights()
  const transients=new Set()
  let transport=null
  const marks=[
    [32,'gull',.65,1,-.61],[155,'pass',.41,1.12,.55],[248,'pass2',.54,.95,-.72],
    [297,'pass',.44,.88,.72],[587,'pass2',.65,1.2,-.4],[761,'gull',.69,1.09,.47],
    [929,'pass',.54,1.1,-.61],[1195,'gull',.62,.97,-.59],[1429,'pass2',.61,.85,.59],
    [1702,'pass',.52,.91,.51],[1800,'pass2',.39,1.12,-.24],[1985,'pass',.61,.86,.31],
    [2061,'pass2',.67,.96,-.37],[2536,'whale',.47,.83,-.68],[2885,'whale',.52,1.06,.53],
    [3122,'whale',.312,.89,-.515],[3335,'whale',.543,.77,.624],
    [3462,'pass',.43,.7,-.22],[3750,'pass',.58,.9,-.7],[3870,'pass2',.6,1,.72],
    [4341,'pass',.52,.8,.31],[4567,'pass2',.52,1.1,-.26],[4625,'pass',.61,1.23,.36],
    [4922,'gull',.63,.86,.49],[5394,'pass2',.52,1.2,.34],[5620,'gull',.59,1.13,-.61],
    [5375.5,'belfry',.536,.916,.04],[5452,'snap',.284,.93,-.424],
    [249,'snap',.325,1.187,.371],[1741,'snap',.268,.894,-.316],
    [2576,'snap',.232,1.214,.241],[3779,'snap',.286,.92,-.247],[4967,'snap',.242,.828,.161]
  ]
  function cue(name,gain=1,rate=1,pan=0,delay=0,loop=false,phase=0){
    const [start,duration]=cues[name]
    const src=context.createBufferSource(),vol=context.createGain()
    const when=context.currentTime+delay
    src.buffer=buffer
    src.playbackRate.value=rate
    vol.gain.value=gain
    src.connect(vol)
    let stereo
    if((pan||name==='propeller')&&context.createStereoPanner){
      stereo=context.createStereoPanner()
      stereo.pan.value=pan
      if(name.startsWith('pass')){
        stereo.pan.setValueAtTime(pan,when)
        stereo.pan.linearRampToValueAtTime(-pan,when+duration/rate)
      }
      vol.connect(stereo).connect(master)
    }else vol.connect(master)
    const voice={src,vol,stereo}
    if(loop){
      src.loop=true
      src.loopStart=start
      src.loopEnd=start+duration
      src.start(when,start+phase*duration)
    }else{
      transients.add(voice)
      src.onended=()=>{
        transients.delete(voice)
        src.disconnect()
        vol.disconnect()
        stereo?.disconnect()
      }
      src.start(when,start,duration)
    }
    return voice
  }
  function cut(){
    lastS=-1
    if(!context)return
    for(const {src} of transients)src.stop()
    transients.clear()
    if(propellers)for(const voice of propellers){
      voice.vol.gain.cancelScheduledValues(context.currentTime)
      voice.vol.gain.setValueAtTime(0,context.currentTime)
    }
  }
  function space(){
    // Four early reflections with no feedback. Their different paths
    // give the station a short, wide decay without smearing the bell.
    returnGain=context.createGain()
    returnGain.gain.value=0
    const lowPass=context.createBiquadFilter()
    lowPass.type='lowpass'
    lowPass.frequency.value=4560
    master.connect(lowPass).connect(returnGain)
    for(const [seconds,level,pan] of [[.037,.233,-.81],[.061,.207,.78],[.124,.143,-.28],[.172,.094,.36]]){
      const d=context.createDelay(.25),gain=context.createGain()
      d.delayTime.value=seconds
      gain.gain.value=level
      returnGain.connect(d).connect(gain)
      if(context.createStereoPanner){
        const p=context.createStereoPanner()
        p.pan.value=pan
        gain.connect(p).connect(context.destination)
      }else gain.connect(context.destination)
    }
  }
  function sync(){
    if(!song)return
    if(enabled&&music&&!held){
      if(transport!==null&&Math.abs(song.currentTime-transport)>.12)song.currentTime=transport
      if(song.paused)song.play().catch(()=>{})
    }else song.pause()
  }
  function initialize(){
    if(context)return
    context=new AudioContext({latencyHint:'interactive'})
    master=context.createGain()
    master.gain.value=.72
    master.connect(context.destination)
    space()
    song=new Audio(score)
    song.loop=true
    song.volume=.74
    song.preload='auto'
    loading=fetch(stems).then(r=>r.arrayBuffer()).then(data=>context.decodeAudioData(data))
      .then(bank=>{
        buffer=bank
        spin=cue('spokes',.085,1,0,0,true)
        wind=cue('wind',.024,1,0,0,true)
        surf=cue('surf',0,.973,0,0,true)
        propellers=[cue('propeller',0,.921,0,0,true),cue('propeller',0,1.035,0,0,true,.517)]
      }).catch(error=>{
        // Decoding effects should not stall the renderer or the score.
        console.warn('Sound effects unavailable',error)
      })
  }
  function enable(value){
    enabled=!!value
    if(enabled)initialize()
    else cut()
    if(context){
      if(enabled&&!held)context.resume().catch(()=>{})
      else context.suspend().catch(()=>{})
    }
    sync()
    onChange(enabled)
  }
  function hold(value){
    if(held===value)return
    held=value
    if(context&&enabled){
      if(held)context.suspend().catch(()=>{})
      else context.resume().catch(()=>{})
    }
    sync()
  }
  function bell(){
    if(!enabled||held)return
    loading.then(()=>{
      if(!buffer||!enabled||held||context.currentTime<lastBell+.195)return
      lastBell=context.currentTime
      cue('bell',.65,1.0,.08)
    })
  }
  function update(a,cam,frame){
    transport=a.scoreTime??null
    const s=a.s
    if(!buffer||!enabled||held){lastS=s;lastTime=a.time;return}
    const now=context.currentTime
    const v=clamp(a.speed/41,.1,1.3)
    const glide=.87+.61*v
    spin.vol.gain.setTargetAtTime((.138+.18*a.coast+.109*v)*(1-.721*a.open),now,.122)
    spin.src.playbackRate.setTargetAtTime(.77+.56*v,now,.091)
    wind.vol.gain.setTargetAtTime(.036+.142*v*v+.093*a.effort,now,.171)
    wind.src.playbackRate.setTargetAtTime(glide,now,.17)
    const tide=frame?.p.y??a.altitude??300
    const waves=.373*(1-ease(6,53,tide))*(.69+.31*v)
    surf.vol.gain.setTargetAtTime(waves,now,.191)
    returnGain.gain.setTargetAtTime(stationReturn(s),now,.142)
    const planes=mix(a,cam,frame)
    for(let i=0;i<planes.length;i++){
      const {gain,pitch,pan}=planes[i],p=propellers[i]
      p.vol.gain.setTargetAtTime(gain,now,.102)
      if(gain>.00001){
        p.src.playbackRate.setTargetAtTime(pitch,now,.118)
        p.stereo?.pan.setTargetAtTime(pan,now,.052)
      }
    }
    if(lastS>=0&&s>lastS&&s-lastS<21){
      for(const [mark,...args] of marks)if(mark>lastS&&mark<=s)cue(...args)
      for(const c of splashes)if(c.s>lastS&&c.s<=s)waterImpact(c,cam,frame,cue)
      landing(a,lastS,cue)
      featherBeat(a,lastTime,cue)
    }
    if(song&&!song.paused&&transport!==null){
      song.playbackRate=clamp(a.playbackRate??1,.4,2)
      if(Math.abs(transport-song.currentTime)>.29)song.currentTime=transport
    }
    lastS=s
    lastTime=a.time
  }
  return {enable,hold,update,cut,bell,get enabled(){return enabled},get music(){return music},
    setMusic(value){music=value;sync()},get loaded(){return Boolean(buffer)},get song(){return song}}
}
