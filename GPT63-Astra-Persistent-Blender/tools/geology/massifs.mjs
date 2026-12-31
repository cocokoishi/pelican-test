// Mapzen terrain tiles from the AWS Open Data collection. All samples
// are in the continental United States. Decode continuous elevations
// before doing any transforms or sculpting in the scale of the film.
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {writeFileSync,mkdirSync,existsSync} from 'node:fs'
const exec=promisify(execFile)
const sources=[['teton',1574,2986],['shuksan',1328,2819],['grinnell',1508,2821]]
const directory='.work/dem'
mkdirSync(directory,{recursive:true})
async function raster(x,y){
  const key='elevation-tiles-prod/terrarium/13/'+x+'/'+y+'.png'
  const file=directory+'/'+x+'_'+y+'.png'
  if(!existsSync(file)){
    for(const domain of ['https://s3.amazonaws.com/','https://elevation-tiles-prod.s3.amazonaws.com/']){
      try {
        const url=domain+(domain.includes('prod')?key.slice(key.indexOf('/')+1):key)
        await exec('curl',['--retry','2','--max-time','45','-fsSL',url,'-o',file])
        break
      }catch(e){if(domain.includes('prod'))throw e}
    }
  }
  const src=(await exec('ffmpeg',['-loglevel','error','-threads','1','-i',file,'-f','rawvideo','-pix_fmt','rgb24','-'],{encoding:'buffer'})).stdout
  if(src.length!==256*256*3)throw Error('Corrupt terrain tile '+file)
  const elevation=new Float32Array(256*256)
  for(let j=0;j<elevation.length;j++)elevation[j]=src[j*3]*256+src[j*3+1]+src[j*3+2]/256-32768
  return elevation
}
for(const [name,x,y] of sources){
  const field=new Float32Array(768*768)
  for(let j=0;j<3;j++){
    const rows=await Promise.all([-1,0,1].map(dx=>raster(x+dx,y+j-1)))
    for(let i=0;i<3;i++)for(let k=0;k<256;k++){
      field.set(rows[i].subarray(k*256,k*256+256),(j*256+k)*768+i*256)
    }
  }
  const peak=field.reduce((a,v,i)=>v>field[a]?i:a,0)
  const min=field.reduce((a,b)=>Math.min(a,b),1e4)
  console.log(name,peak%768,peak/768|0,'range',min,field[peak])
  writeFileSync(directory+'/'+name+'.f32',new Uint8Array(field.buffer))
}
