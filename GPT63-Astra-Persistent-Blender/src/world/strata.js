import {TextureLoader} from 'three'
import capes from '../../assets/natural/headland.wing'
import chalk from '../../assets/natural/cliff1.webp'
import chalkShape from '../../assets/natural/cliff1-relief.webp'
import granite from '../../assets/natural/cliff2.webp'
import graniteShape from '../../assets/natural/cliff2-relief.webp'
import {decodeSurveys} from './scans.js'

export async function survey(){
  const loader=new TextureLoader()
  const [scans,...materials]=await Promise.all([decodeSurveys(capes),...[chalk,chalkShape,granite,graniteShape].map(t=>loader.loadAsync(t))])
  const maps={}
  for(const [i,key] of ['chalkColor','chalkDetail','graniteColor','graniteDetail'].entries()){
    materials[i].anisotropy=8
    maps[key]={value:materials[i]}
  }
  return {scans,maps}
}
