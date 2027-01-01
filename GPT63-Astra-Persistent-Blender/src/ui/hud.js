import {portraits} from '../ride/closeup.js'
import {clamp,wrap} from '../ride/rail.js'

export const $=id=>document.getElementById(id)
const names=['电影跟拍','侧面跟拍','后方追车','车把视角']
const track=$('track')
const icon=(button,name,label)=>{
  const node=$(button)
  node.querySelector('use').setAttribute('href','#ic-'+name)
  node.setAttribute('aria-label',label)
}
export function soundIcon(active){
  icon('audio',active?'sound':'muted',active?'关闭声音':'开启声音')
  $('audio').setAttribute('aria-pressed',String(active))
}
const pad=i=>String(i+1).padStart(2,'0')
const events=(el,types,f,options)=>types.split(' ').forEach(type=>el.addEventListener(type,f,options))

export function hud({rail,ride,lens,sound,photo,quality,refresh}){
  const a=ride.state
  let tipTimer,messageTimer,previousAct=-1,priorSpeed=-1
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let manual=false
  function toast(message){
    const el=$('toast')
    el.textContent=message
    el.classList.add('visible')
    clearTimeout(messageTimer)
    messageTimer=setTimeout(()=>el.classList.remove('visible'),1610)
  }
  function remember(key,value){
    try{localStorage.setItem('vertigo.v1.'+key,String(value))}catch{}
  }
  function read(key){
    try{return localStorage.getItem('vertigo.v1.'+key)}catch{return null}
  }
  function sync(){
    const hide=document.body.classList.contains('hide')
    const active=$('options').open||$('atlas').open
    a.paused=paused||active||scrubbing||document.hidden
    sound.hold(a.paused)
    icon('pause',paused?'play':'pause',paused?'继续骑行':'暂停')
    document.body.classList.toggle('paused',paused)
    document.body.classList.toggle('rushing',a.boost&&!a.paused)
    $('burst').querySelector('span').textContent=paused?'继续骑行':a.boost?'加速中':'按住加速'
    $('burst').setAttribute('aria-label',paused?'继续骑行':'按住加速')
    $('burst').querySelector('use').setAttribute('href',paused?'#ic-play':'#ic-fast')
    $('interface').inert=hide
    refresh()
  }
  let paused=false,scrubbing=false
  const subject=$('subject')
  for(const [i,{title}] of portraits.entries())subject.add(new Option(title,i))
  function detail(index){
    if(!paused)pause()
    lens.reset()
    const slot=(index+portraits.length)%portraits.length
    lens.input.subject=slot
    subject.value=String(slot)
    $('focus-title').textContent=slot?portraits[slot].title:'近看细节'
    refresh()
  }
  function resetDetail(){
    if(!lens.input.subject)return
    lens.input.subject=0
    subject.selectedIndex=0
    $('focus-title').textContent='近看细节'
    lens.reset()
  }
  $('prev-part').onclick=()=>detail(lens.input.subject-1)
  $('next-part').onclick=()=>detail(lens.input.subject+1)
  subject.onchange=()=>{detail(subject.selectedIndex);subject.blur()}
  $('snap').onclick=shutter
  function pause(){
    paused=!paused
    if(!paused)resetDetail()
    a.brake=false
    a.boost=false
    sync()
  }
  function toggleOverlay(){
    document.body.classList.toggle('hide')
    if(document.body.classList.contains('hide'))toast('轻点画面或按 H 恢复界面')
    sync()
  }
  function setMild(value,notify=true){
    a.mild=!!value
    $('stable').checked=a.mild
    if(notify){
      manual=true
      remember('stable',a.mild)
      toast(a.mild?'已减弱动效':'已恢复完整运镜')
    }
    refresh()
  }
  let previousView=0
  function view(selected){
    resetDetail()
    const {input}=lens
    const from=input.mode
    if(a.mild)setMild(false)
    input.mode=selected??(from+1)%names.length
    if(from!==3)previousView=from
    if(from===3||input.mode===3||a.paused)lens.reset()
    $('view').setAttribute('aria-label','切换镜头 · '+names[input.mode])
    toast(names[input.mode])
    refresh()
  }
  function handlebar(){view(lens.input.mode===3&&!a.mild?previousView:3)}
  function ring(){
    ride.soundBell()
    sound.bell()
    refresh()
  }
  function go(s){
    sound.cut()
    ride.seek(s)
    lens.reset()
    previousAct=-1
    refresh()
  }
  function goTo(i){
    if(!rail.acts[i])return
    go(rail.acts[i].start)
    if($('atlas').open)$('atlas').close()
    else toast(pad(i)+'　'+rail.acts[i].title)
  }
  function fullscreen(){
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>toast('无法退出全屏'))
    else document.documentElement.requestFullscreen?.().catch(()=>toast('当前窗口无法全屏'))
  }
  function modal(id){
    a.boost=false
    a.brake=false
    $(id).showModal()
    sync()
  }
  function shutter(){
    if($('options').open)$('options').close()
    toast('正在保存照片')
    photo().then(()=>toast('已导出无界面照片')).catch(()=>toast('照片保存失败'))
  }
  $('audio').onclick=()=>sound.enable(!sound.enabled)
  $('settings').onclick=()=>modal('options')
  $('location').onclick=()=>modal('atlas')
  $('view').onclick=()=>view()
  $('pause').onclick=pause
  $('full').onclick=fullscreen
  if(!document.fullscreenEnabled)$('full').hidden=true
  document.addEventListener('fullscreenchange',()=>{
    const full=!!document.fullscreenElement
    icon('full',full?'exit':'full',full?'退出全屏':'全屏')
  })
  $('save').onclick=shutter
  $('hide').onclick=()=>{$('options').close();toggleOverlay()}
  $('reset').onclick=()=>{$('options').close();resetDetail();go(0);paused=false;sync()}
  $('stable').onchange=e=>setMild(e.target.checked)
  $('quality').onchange=e=>{
    const value=e.target.value
    quality(value);remember('quality',value)
    refresh()
  }
  $('music').onchange=e=>{
    sound.setMusic(e.target.checked)
    remember('music',sound.music)
    if(sound.music&&!sound.enabled)sound.enable(true)
  }
  for(const dialog of document.querySelectorAll('dialog')){
    dialog.querySelector('.dismiss').onclick=()=>dialog.close()
    dialog.addEventListener('close',sync)
    dialog.addEventListener('click',e=>{
      const box=dialog.getBoundingClientRect()
      if(e.target===dialog&&(e.clientX<box.left||e.clientX>=box.right||e.clientY<box.top||e.clientY>=box.bottom))dialog.close()
    })
  }
  // Route strip. Scrubbing is transactional with respect to a pre-existing
  // pause. Releasing it never starts playback if the rider was already paused.
  const dots=rail.acts.map(({title,label,start},i)=>{
    const el=document.createElement('button')
    el.innerHTML='<small><b>'+pad(i)+'</b> '+label+'</small><span>'+title+'</span>'
    el.style.setProperty('--still','var(--still-'+i+')')
    el.onclick=()=>goTo(i)
    $('routes').append(el)
    const dot=document.createElement('i')
    dot.style.left=(start/rail.length*100)+'%'
    $('stops').append(dot)
    return {dot,el}
  })
  const end=document.createElement('i')
  end.style.left='100%';$('stops').append(end)
  function preview(e,move=false){
    const rect=track.getBoundingClientRect()
    const frac=clamp((e.clientX-rect.left)/rect.width,0,.999999)
    const next=frac*rail.length,i=rail.actAt(next)
    const tip=$('tip')
    tip.hidden=false
    tip.textContent=rail.acts[i].title+'　'+(next/1000).toFixed(2)+' km'
    tip.style.left=clamp(frac*rect.width,63,rect.width-63)+'px'
    if(move)go(next)
  }
  track.onpointerdown=e=>{
    if(e.button!==0)return
    track.setPointerCapture(e.pointerId)
    scrubbing=true;a.boost=false;sync();preview(e,true)
  }
  track.onpointermove=e=>preview(e,scrubbing)
  track.onpointerleave=()=>{if(!scrubbing)$('tip').hidden=true}
  events(track,'pointerup pointercancel lostpointercapture',()=>{
    $('tip').hidden=true
    if(scrubbing){scrubbing=false;sync()}
  })
  track.onkeydown=e=>{
    const move={ArrowLeft:-22,ArrowRight:22,ArrowUp:100,ArrowDown:-100}
    if(e.code==='Home')go(0)
    else if(e.code==='End')go(rail.length-.05)
    else if(move[e.code])go(clamp(a.s+move[e.code],0,rail.length-.05))
    else return
    e.preventDefault();e.stopPropagation()
  }
  // A short tap rings the bell. A still press adds power. Dragging takes
  // control of the camera even when the film is paused.
  const canvas=$('world'),input=lens.input
  const touches=new Map()
  let drag=false,holdTimer,origin,started,hiddenTap=false,pinch=0
  function throttle(value){
    if(value&&paused){pause();return}
    if(a.boost===value)return
    a.boost=value
    sync()
  }
  function release(){
    clearTimeout(holdTimer)
    touches.clear();input.hold=false;pinch=0;drag=false
    throttle(false)
    a.brake=false
  }
  function gap(){
    const [A,B]=Array.from(touches.values())
    return Math.max(2,Math.hypot(A.x-B.x,A.y-B.y))
  }
  function down(e){
    if(e.button!==0&&e.button!==2)return
    const p={x:e.clientX,y:e.clientY}
    e.currentTarget.setPointerCapture(e.pointerId)
    touches.set(e.pointerId,p)
    clearTimeout(holdTimer)
    hiddenTap=document.body.classList.contains('hide')
    if(touches.size>1){
      drag=true;pinch=gap()
    }else{
      drag=e.button!==0
      origin=p
      started=performance.now()
      if(!drag&&!a.paused&&!hiddenTap)holdTimer=setTimeout(()=>throttle(true),196)
    }
  }
  function move(e){
    const old=touches.get(e.pointerId)
    if(!old)return
    const p={x:e.clientX,y:e.clientY}
    touches.set(e.pointerId,p)
    if(!drag&&Math.hypot(p.x-origin.x,p.y-origin.y)>8)drag=true
    if(!drag)return
    clearTimeout(holdTimer)
    throttle(false)
    input.hold=true
    if(touches.size>1){
      const size=gap()
      input.zoom=clamp(input.zoom*pinch/size,input.subject?.264:.57,2.33)
      pinch=size
    }else{
      const dx=p.x-old.x,dy=p.y-old.y
      if(!input.subject&&input.mode===3&&!a.mild){
        input.yaw=clamp(input.yaw-dx*.0047,-.86,.86)
        input.elevation=clamp(input.elevation+dy*.0047,-.574,.511)
      }else{
        input.yaw=wrap(input.yaw-dx*.0072+Math.PI,Math.PI*2)-Math.PI
        input.elevation=clamp(input.elevation+dy*.0047,input.subject?-.891:-.38,1.23)
        if(input.subject)input.yaw=clamp(input.yaw,-1.254,1.157)
      }
    }
    input.orbit=3.1
    refresh()
  }
  function up(e){
    if(!touches.has(e.pointerId))return
    const tap=!drag&&performance.now()-started<250
    touches.delete(e.pointerId)
    if(touches.size)return
    if(tap&&e.type==='pointerup'){
      if(hiddenTap)toggleOverlay()
      else if(paused)pause()
      else ring()
    }
    release()
  }
  for(const el of [canvas,$('movie')].filter(Boolean)){
    el.addEventListener('pointerdown',down)
    el.addEventListener('pointermove',move)
    events(el,'pointerup pointercancel lostpointercapture',up)
    el.oncontextmenu=e=>e.preventDefault()
    el.onwheel=e=>{
      e.preventDefault()
      input.zoom=clamp(input.zoom*Math.exp(e.deltaY*.001),input.subject?.264:.57,2.33)
      input.orbit=2.4;refresh()
    }
  }
  const boost=$('burst')
  boost.onpointerdown=e=>{
    if(e.button!==0)return
    boost.setPointerCapture(e.pointerId)
    throttle(true)
  }
  events(boost,'pointerup pointercancel lostpointercapture',()=>throttle(false))
  boost.onclick=e=>{if(e.detail===0&&!a.boost){throttle(true);setTimeout(()=>throttle(false),1500)}}
  // Pointer activation should not leave the space bar trapped on a button.
  document.addEventListener('pointerup',e=>{
    const b=e.target.closest('button')
    if(b&&b.closest('main'))b.blur()
  })
  const keys={KeyZ:()=>detail(lens.input.subject+1),KeyB:ring,KeyC:view,KeyV:handlebar,KeyP:pause,Escape:pause,KeyF:fullscreen,
    KeyR:()=>go(0),KeyM:()=>setMild(!a.mild),KeyH:toggleOverlay,KeyK:shutter,
    KeyA:()=>sound.enable(!sound.enabled),KeyG:()=>modal('options')}
  addEventListener('keydown',e=>{
    if(e.target===subject||e.altKey||e.metaKey||e.ctrlKey||$('options').open||$('atlas').open)return
    if(e.code==='Space'&&e.target.tagName==='BUTTON'&&e.target!==boost)return
    if(e.code==='Space'||e.code==='ArrowUp'){
      e.preventDefault()
      if(!e.repeat)throttle(true)
    }else if(e.code==='ArrowDown'){e.preventDefault();a.brake=true}
    else if(!e.repeat){
      if(/^[1-6]$/.test(e.key))goTo(Number(e.key)-1)
      else keys[e.code]?.()
    }
  })
  addEventListener('keyup',e=>{
    if(e.code==='Space'||e.code==='ArrowUp')throttle(false)
    if(e.code==='ArrowDown')a.brake=false
  })
  addEventListener('blur',release)
  document.addEventListener('visibilitychange',()=>{release();sync()})
  reduce.addEventListener('change',e=>{if(!manual)setMild(e.matches,false)})
  manual=read('stable')!==null
  setMild(manual?read('stable')==='true':reduce.matches,false)
  const saved=read('quality')
  if(['auto','high','low'].includes(saved))$('quality').value=saved
  quality($('quality').value)
  $('music').checked=read('music')!=='false'
  sound.setMusic($('music').checked)
  sync()
  function display(i){
    if(i!==previousAct){
      previousAct=i
      $('place').textContent=rail.acts[i].title
      $('chapter').textContent=pad(i)
      $('roman').textContent=rail.acts[i].label
      dots.forEach(({dot,el},n)=>{
        dot.classList.toggle('done',n<=i)
        if(n===i)el.setAttribute('aria-current','true')
        else el.removeAttribute('aria-current')
      })
    }
    const speed=Math.round(a.speed*3.6)
    if(speed!==priorSpeed){
      $('speed').textContent=speed
      $('revs').style.transform='scaleX('+clamp(speed/202,.045,1)+')'
      priorSpeed=speed
    }
    const frac=wrap(a.s,rail.length)/rail.length
    $('passed').style.transform='scaleX('+frac+')'
    $('marker').style.left=100*frac+'%'
    const pc=String(Math.round(100*frac))
    if(track.getAttribute('aria-valuenow')!==pc){
      track.setAttribute('aria-valuenow',pc)
      track.setAttribute('aria-valuetext',rail.acts[i].title+' '+pc+'%')
    }
  }
  return {display,toast,goTo,pause,release,sync}
}
