import score from '../../assets/sound/thermal.mp3'
import stems from '../../assets/sound/ambience.mp3'
import cues from '../../assets/sound/cues.json'
import {clamp} from './rail.js'

// The score can stream independently of the short, sample-accurate cues.
// All files are inline. No network fetch and no AudioContext before a gesture.
export function makeSound(onChange){
  let enabled=false,music=true,held=false,context,buffer,loading,master,song
  let spin,wind,lastS=-1,lastBell=-100,offset=0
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
    [4922,'gull',.63,.86,.49],[5394,'pass2',.52,1.2,.34],[5620,'gull',.59,1.13,-.61]
  ]
  function cue(name,gain=1,rate=1,pan=0,loop=false){
    const [start,duration]=cues[name]
    const src=context.createBufferSource(),vol=context.createGain()
    src.buffer=buffer
    src.playbackRate.value=rate
    vol.gain.value=gain
    src.connect(vol)
    if(pan&&context.createStereoPanner){
      const stereo=context.createStereoPanner()
      stereo.pan.value=pan
      if(name.startsWith('pass')){
        stereo.pan.linearRampToValueAtTime(-pan,context.currentTime+duration/rate)
      }
      vol.connect(stereo).connect(master)
    }else vol.connect(master)
    if(loop){
      src.loop=true
      src.loopStart=start
      src.loopEnd=start+duration
      src.start(0,start)
    }else src.start(0,start,duration)
    return {src,vol}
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
    song=new Audio(score)
    song.loop=true
    song.volume=.74
    song.preload='auto'
    loading=fetch(stems).then(r=>r.arrayBuffer()).then(data=>context.decodeAudioData(data))
      .then(bank=>{
        buffer=bank
        spin=cue('spokes',.085,1,0,true)
        wind=cue('wind',.024,1,0,true)
      })
  }
  function enable(value){
    enabled=!!value
    if(enabled)initialize()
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
      if(!enabled||held||context.currentTime<lastBell+.195)return
      lastBell=context.currentTime
      cue('bell',.65,1.0,.08)
    })
  }
  function update(a){
    transport=a.scoreTime??null
    const s=a.s
    if(!buffer||!enabled||held){lastS=s;return}
    const now=context.currentTime
    const v=clamp(a.speed/41,.1,1.3)
    const glide=.87+.61*v
    spin.vol.gain.setTargetAtTime(.138+.18*a.coast+.109*v,now,.122)
    spin.src.playbackRate.setTargetAtTime(.77+.56*v,now,.091)
    wind.vol.gain.setTargetAtTime(.036+.142*v*v+.093*a.effort,now,.171)
    wind.src.playbackRate.setTargetAtTime(glide,now,.17)
    if(lastS>=0&&s>lastS&&s-lastS<21)for(const [mark,...args] of marks){
      if(mark>lastS&&mark<=s)cue(...args)
    }
    if(song&&!song.paused&&transport!==null){
      song.playbackRate=clamp(a.playbackRate??1,.4,2)
      if(Math.abs(transport-song.currentTime)>.29)song.currentTime=transport
    }
    lastS=s
  }
  return {enable,hold,update,bell,get enabled(){return enabled},get music(){return music},
    setMusic(value){music=value;sync()},get loaded(){return Boolean(buffer)},get song(){return song}}
}
