import {execFileSync} from 'node:child_process'
const [list,ncols='3',prefix='proof']=process.argv.slice(2)
const numbers=JSON.parse(list)
const cols=+ncols
const film=numbers.map(x=>({s:x,graded:!!process.env.GRADE,shadow:process.env.GRADE?1:0,lod:process.env.GRADE?0:1,...(typeof x==='number'?{}:x)}))
execFileSync(process.execPath,['tools/shots.mjs',JSON.stringify(film)],{env:{W:'576',H:'324',CLEAN:'1',...process.env,PREFIX:prefix},stdio:'inherit'})
const rows=Math.ceil(film.length/cols)
execFileSync('ffmpeg',['-loglevel','error','-y','-i','.work/'+prefix+'%d.png','-vf','tile='+cols+'x'+rows+':nb_frames='+film.length+':padding=4:color=0x112239','-frames:v','1','.work/'+prefix+'-sheet.png'])
