import {routes,LEG,SPEED,total,moment} from './routes.js'
const key='pelican-coast-v1'
const bounded=(n,max)=>Number.isFinite(n)?Math.max(0,Math.min(n,max)):0
export const stops=[225,584,948,1286,1650,2027,2365,2715]
export const visits=['迎风的白鸥','迷路的邮件','空中信使','乘风的小鸟','晚到的信','远行的白鸥','云上的问候','最后一班邮差']
export const maxStamps=routes.length*stops.length
export const position=id=>Math.floor(id/stops.length)*LEG+stops[id%stops.length]
const valid=id=>Number.isInteger(id)&&id>=0&&id<maxStamps
function restore(a){return new Set(Array.isArray(a)?a.filter(valid):[])}
export function journey(){
 let saved={},canSave=true
 try{saved=JSON.parse(localStorage.getItem(key)||'null')||{}}catch{saved={}}
 const stamps=restore(saved.stamps),gold=restore(saved.gold)
 const portraits=Array(routes.length).fill(null)
 try{
  for(const route of routes){
   const shot=localStorage.getItem(key+'-snap-'+route.i)
   if(typeof shot==='string'&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(shot))portraits[route.i]=shot
  }
 }catch{}
 let progress=bounded(saved.distance,total),preview=null,retry=null
 let lastSaved=progress,outfit=Math.floor(bounded(saved.outfit,8))
 function save(){
  if(!canSave)return
  try{
   localStorage.setItem(key,JSON.stringify({distance:progress,stamps:[...stamps],gold:[...gold],outfit}))
   lastSaved=progress
  }catch{canSave=false}
 }
 function state(){
  const d=preview??progress
  const at=moment(d)
  const stop=stops.findIndex(point=>Math.abs(point-at.local)<55)
  const id=at.route.i*stops.length+stop
  const offset=at.local-stops[stop]
  const radius=11-at.route.region*.86
  const event=stop<0?null:{id,offset,radius,name:visits[stop],collected:stamps.has(id),perfect:Math.abs(offset)<=radius,golden:gold.has(id)}
  return {...at,d,event,finished:d>=total,preview:preview!==null,retry:retry!==null}
 }
 function advance(dt){
  const prev=state(),step=SPEED*dt
  if(retry!==null){
   const center=position(retry)
   preview=center-54+(preview-center+54+step)%108
  }else if(preview!==null){
   preview=prev.route.i*LEG+(prev.local+step)%LEG
  }else{
   progress=Math.min(progress+step,total)
   if(progress-lastSaved>=30||prev.route.i!==moment(progress).route.i||progress===total)save()
  }
  return state()
 }
 function ring(){
  const {event,preview,retry}=state()
  if(preview&&!retry||!event||event.golden)return false
  if(event.collected&&!event.perfect)return false
  if(event.perfect)gold.add(event.id)
  stamps.add(event.id);save();return true
 }
 function unlocked(i){return i===0||(i===8?gold.size===maxStamps:progress>=i*3*LEG||gold.size>=i*8)}
 return {
  state,advance,save,ring,unlocked,portraits,
  photograph(i,src){
   if(i!==state().route.i||state().retry||portraits[i])return false
   portraits[i]=src
   try{localStorage.setItem(key+'-snap-'+i,src)}catch{save()}
   return true
  },
  visit(i){retry=null;preview=i===null?null:i*LEG},
  retry(id){if(!valid(id)||progress<position(id)-55)return;retry=id;preview=position(id)-54},
  wear(i){if(Number.isInteger(i)&&i>=0&&i<=8&&unlocked(i)){outfit=i;save()}},
  medal(id){return gold.has(id)?2:stamps.has(id)?1:0},
  get progress(){return progress},get writable(){return canSave},get outfit(){return outfit},
  get count(){return stamps.size},get gold(){return gold.size},
  score(i){return stops.filter((_,j)=>stamps.has(i*stops.length+j)).length}
 }
}
