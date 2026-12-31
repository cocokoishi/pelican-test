import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync,mkdirSync,writeFileSync,copyFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {storyboard} from './plan.mjs'

const path=resolve(process.argv[2]||'.work/picture')
if(existsSync(resolve(path,'settings.json')))throw Error('This take already exists. Supply a new output directory to change the cut.')
const width=+(process.env.W||1024)
const height=+(process.env.H||576)
if(width/height!==16/9||height%2)throw Error('Use a 16:9 frame with even dimensions')
const {frames,order,fps}=storyboard()
const movie=JSON.stringify(frames)
const options={shadow:2,lod:0,volume:true,graded:true,frozen:false}
execFileSync(process.execPath,['tools/build.mjs','--dev','--no-film'],{stdio:'inherit'})
const hash=createHash('sha256').update(readFileSync('.work/dev.html')).update(movie)
  .update(JSON.stringify({options,width,height})).digest('hex')
mkdirSync(resolve(path,'frames'),{recursive:true})
copyFileSync('.work/dev.html',resolve(path,'render.html'))
writeFileSync(resolve(path,'frames.json'),movie)
writeFileSync(resolve(path,'settings.json'),JSON.stringify({hash,width,height,options,order,fps},null,2)+'\n')
for(const {label,first,last,chapter} of order){
  console.log(chapter+1,label,first,last,frames[first].a.s.toFixed(2),frames[last].a.s.toFixed(2))
}
console.log(path,hash.slice(0,16),frames.length,'frames at',fps,'fps')
