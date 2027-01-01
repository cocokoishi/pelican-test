// Reproduce the six stills used in the chapter selector and WebGL fallback.
import {mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const src='.work/final/'
const distances=[0,2636,801,1905,3840,5036]
mkdirSync(src,{recursive:true})
mkdirSync('assets/frames',{recursive:true})
if(!process.argv.includes('--encode')){
  const poses=distances.map(s=>({s,shadow:2,volume:true}))
  execFileSync(process.execPath,['tools/shots.mjs',JSON.stringify(poses)],{
    env:{...process.env,W:'1384',H:'780',PREFIX:'final/coast',CLEAN:'1',RELEASE:'0'},stdio:'inherit'})
}
for(const [index,frame] of [0,2,3,1,4,5].entries()){
  execFileSync('ffmpeg',['-v','error','-y','-i',src+'coast'+frame+'.png','-frames:v','1',
    '-vcodec','libwebp','-q:v','91','-compression_level','5','assets/frames/leg-'+index+'.webp'])
}
