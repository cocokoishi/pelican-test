import base0 from '../../assets/material/0-base.webp'
import relief0 from '../../assets/material/0-relief.webp'
import base1 from '../../assets/material/1-base.webp'
import relief1 from '../../assets/material/1-relief.webp'
import base2 from '../../assets/material/2-base.webp'
import relief2 from '../../assets/material/2-relief.webp'
import base3 from '../../assets/material/3-base.webp'
import relief3 from '../../assets/material/3-relief.webp'
import base4 from '../../assets/material/4-base.webp'
import relief4 from '../../assets/material/4-relief.webp'
import base5 from '../../assets/material/5-base.webp'
import relief5 from '../../assets/material/5-relief.webp'
import base6 from '../../assets/material/6-base.webp'
import relief6 from '../../assets/material/6-relief.webp'
import base7 from '../../assets/material/7-base.webp'
import relief7 from '../../assets/material/7-relief.webp'
import base8 from '../../assets/material/8-base.webp'
import relief8 from '../../assets/material/8-relief.webp'
import base9 from '../../assets/material/9-base.webp'
import relief9 from '../../assets/material/9-relief.webp'
import base10 from '../../assets/material/10-base.webp'
import relief10 from '../../assets/material/10-relief.webp'
import base11 from '../../assets/natural/reef1.webp'
import relief11 from '../../assets/natural/reef1-relief.webp'
import base12 from '../../assets/natural/reef2.webp'
import relief12 from '../../assets/natural/reef2-relief.webp'
const baseMaps=[base0,base1,base2,base3,base4,base5,base6,base7,base8,base9,base10,base11,base12]
const reliefMaps=[relief0,relief1,relief2,relief3,relief4,relief5,relief6,relief7,relief8,relief9,relief10,relief11,relief12]
import {DataArrayTexture,RepeatWrapping,LinearMipmapLinearFilter,LinearFilter} from 'three'

let cache
async function array(sources){
  const size=1024
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d',{willReadFrequently:true,alpha:false})
  const pixels=new Uint8Array(size*size*sources.length*4)
  ctx.translate(0,size)
  ctx.scale(1,-1)
  // Direct blob-free decoding is useful on file: URLs with no server.
  await Promise.all(sources.map(async (src,i)=>{
    const img=new Image()
    img.src=src
    await img.decode()
    ctx.drawImage(img,0,0,size,size)
    pixels.set(ctx.getImageData(0,0,size,size).data,i*4*size*size)
  }))
  canvas.width=canvas.height=1
  const map=new DataArrayTexture(pixels,size,size,sources.length)
  map.wrapS=map.wrapT=RepeatWrapping
  map.magFilter=LinearFilter
  map.minFilter=LinearMipmapLinearFilter
  map.anisotropy=6
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}
export function library(){
  if(!cache)cache=Promise.all([array(baseMaps),array(reliefMaps)]).then(([a,b])=>({
    paintAtlas:{value:a},surfaceAtlas:{value:b}
  }))
  return cache
}

export {materials} from "./laminate.js"
