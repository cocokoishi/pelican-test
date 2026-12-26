import {routes,regions,LEG,SPEED,total,moment} from './routes.js'
const key='pelican-coast-v1'
const bounded=(n,max)=>Number.isFinite(n)?Math.max(0,Math.min(n,max)):0
export const stops=[225,584,948,1286,1650,2027,2365,2715]
export const visits=['迎风的白鸥','迷路的邮件','空中信使','乘风的小鸟','晚到的信','远行的白鸥','云上的问候','最后一班邮差']
export function journey(){
 let saved={},canSave=true
 try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{canSave=false}
 const stamps=new Set(Array.isArray(saved.stamps)?saved.stamps.filter(v=>Number.isInteger(v)&&v>=0&&v<routes.length*stops.length):[])
 let progress=bounded(saved.distance,total),preview=null
 let lastSaved=progress
 function save(){
  if(!canSave)return
  try{localStorage.setItem(key,JSON.stringify({distance:progress,stamps:[...stamps]}));lastSaved=progress}
  catch{canSave=false}
 }
 function state(){
  const d=preview??progress
  const at=moment(d)
  const stop=stops.findIndex(point=>Math.abs(point-at.local)<55)
  const id=at.route.i*stops.length+stop
  const event=stop<0?null:{id,offset:at.local-stops[stop],name:visits[stop],collected:stamps.has(id)}
  return {...at,d,event,finished:d>=total,preview:preview!==null}
 }
 function advance(dt){
  const prev=state(),step=SPEED*dt
  if(preview!==null){
   preview=prev.route.i*LEG+(prev.local+step)%LEG
  }else{
   progress=Math.min(progress+step,total)
   if(progress-lastSaved>=30||prev.route.i!==moment(progress).route.i||progress===total)save()
  }
  return state()
 }
 function ring(){
  const {event,preview}=state()
  if(preview||!event||event.collected)return false
  stamps.add(event.id);save();return true
 }
 return {
  state,advance,save,ring,
  visit(i){preview=i===null?null:i*LEG},
  get progress(){return progress},get writable(){return canSave},
  get count(){return stamps.size},
  score(i){return stops.filter((_,j)=>stamps.has(i*stops.length+j)).length}
 }
}
