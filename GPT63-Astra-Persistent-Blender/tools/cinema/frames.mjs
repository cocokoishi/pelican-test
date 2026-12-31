import {resolve} from 'node:path'
import {existsSync,readFileSync} from 'node:fs'

export function production(folder){
  const path=resolve(folder||'.work/picture')
  const settings=JSON.parse(readFileSync(resolve(path,'settings.json')))
  const frames=JSON.parse(readFileSync(resolve(path,'frames.json')))
  function file(index){
    return resolve(path,'frames',String(index).padStart(5,'0')+'.jpg')
  }
  function done(index){
    if(!existsSync(file(index)))return false
    return validFrame(readFileSync(file(index)),settings)
  }
  return {path,frames,...settings,file,done}
}

// Require SOI, EOI and a valid frame header at the chosen raster size. The
// single atomic rename below protects interrupted transfers from resuming
// on a partial JPEG, including a frame lost halfway through a browser crash.
export function validFrame(b,{width,height}){
  if(b.length<256||b.readUInt16BE(0)!==0xffd8||b.readUInt16BE(b.length-2)!==0xffd9)return false
  let n=2
  while(n+10<b.length&&b[n]===255){
    const id=b[n+1],size=b.readUInt16BE(n+2)
    if(size<2||size+n+2>=b.length)break
    if(id===0xc0||id===0xc1||id===0xc2){
      return b.readUInt16BE(n+5)===height&&b.readUInt16BE(n+7)===width
    }
    n+=size+2
  }
  return false
}

export function selected(order,list){
  const result=new Set()
  const add=(a,b=a,step=1)=>{
    if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<a||b>order.at(-1).last||step<=0)
      throw Error('Invalid frame range '+a+' to '+b)
    for(let i=a;i<=b;i+=step)result.add(i)
  }
  if(!list.length)list=['all']
  for(const name of list){
    if(name==='all')add(0,order.at(-1).last)
    else if(name==='proofs'){
      for(const {first,last} of order)add(Math.round((first+last)*.5))
    }else if(/^\d+(-\d+(:\d+)?)?$/.test(name)){
      const [a,b,j]=name.split(/[-:]/).map(Number)
      add(a,b,j)
    }else{
      const item=order.find(q=>q.label===name)
      if(!item)throw Error('Unknown take '+name)
      add(item.first,item.last)
    }
  }
  return [...result]
}
