// Build-time downloads only. No remote resources are used by the viewer.
import {readFileSync,existsSync,mkdirSync,statSync,writeFileSync,renameSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
export const directory='.work/haven'
mkdirSync(directory,{recursive:true})
function request(url,path,size){
 if(existsSync(path)&&(!size||statSync(path).size===size))return path
 const host=new URL(url)
 if(host.protocol!=='https:'||!['api.polyhaven.com','dl.polyhaven.org'].includes(host.hostname))
   throw Error('Unexpected source domain for '+path)
 execFileSync('curl',['--fail','-sS','--retry','2','--max-time','120','-L','-o',path+'.tmp',url])
 if(size&&statSync(path+'.tmp').size!==size)throw Error('Incomplete transfer '+path)
 renameSync(path+'.tmp',path)
 return path
}
export function files(name){
 const path=request('https://api.polyhaven.com/files/'+name,directory+'/'+name+'.json')
 return JSON.parse(readFileSync(path,'utf8'))
}
export function asset(name,key='Diffuse',size='1k',type='jpg'){
 const info=files(name)
 const entry=info[key]?.[size]?.[type]
 if(!entry)return null
 return request(entry.url,directory+'/'+name+'_'+key+'_'+size+'.'+type,entry.size)
}
export const palette=['rock_face_03','marble_cliff_05','aerial_rocks_04','aerial_rocks_02',
  'rough_wood','rusty_metal_02','asphalt_02','precast_concrete_wall','denim_fabric_03','brown_leather','coast_sand_rocks_02']
