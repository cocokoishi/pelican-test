import {asset,palette} from './haven.mjs'
import {execFileSync} from 'node:child_process'
import {mkdirSync,statSync} from 'node:fs'
const dir='assets/material'
mkdirSync(dir,{recursive:true})
const N=1024
const read=path=>execFileSync('ffmpeg',['-v','error','-i',path,'-vf','scale=1024:1024','-frames:v','1',
    '-pix_fmt','rgb24','-f','rawvideo','-'],{maxBuffer:N*N*4})
function encode(bytes,name,quality){
 const dest=dir+'/'+name+'.webp'
 execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1024x1024','-i','-',
    '-frames:v','1','-vcodec','libwebp','-compression_level','6','-q:v',String(quality),dest],{input:bytes})
 return Math.ceil(statSync(dest).size/1024)
}
for(const [i,name] of palette.entries()){
 if(process.argv.length>2&&!process.argv.slice(2).includes(name))continue
 const size=([1,2,3,6,7,10].includes(i))?'2k':'1k'
 const color=read(asset(name,'Diffuse',size)),orm=read(asset(name,'arm',size)),normal=read(asset(name,'nor_gl',size))
 // Bake small-scale cavity into the colour map. Use the blue channel of
 // the tangent normal for roughness. The positive Z is reconstructed.
 for(let k=0;k<color.length;k+=3){
   const ao=.385+.615*orm[k]/255
   for(let c=0;c<3;c++)color[k+c]=Math.round(ao*color[k+c])
   normal[k+2]=orm[k+1]
 }
 console.log(name,encode(color,i+'-base',88),encode(normal,i+'-relief',91),'KiB')
}
