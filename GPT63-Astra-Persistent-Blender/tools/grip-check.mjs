// Run after tools/sculpt.sh. The raw groups retain Blender object names.
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {Matrix4} from 'three'
import {makeRig} from '../src/actor/rig.js'
const {joints}=JSON.parse(readFileSync('.work/model.json'))
const bones=Object.fromEntries(joints.map(k=>[k,new Matrix4()]))
const rig=makeRig(bones)
const frames=[]
for(const turn of [0,1,-1]){
  for(const open of [0,.002,.006,.009,.014,.021,.033,.043,.049,.057,.063,.069,.077,.081,.085,.09,.1,.13,.174,.21,.26,.31,.47,.74,1]){
    const effort=Math.abs(turn),time=1.451+1.298*open+turn
    const state={time,angle:-8*time,stroke:1,turn,effort,pressure:effort,bell:effort,wind:effort,open}
    rig.animate(state)
    frames.push([turn,open,joints.map(k=>bones[k].toArray())])
  }
}
writeFileSync('.work/grips.json',JSON.stringify(frames))
execFileSync('blender',['-b','--factory-startup','-t','1','--python-exit-code','1',
  '--python','tools/sculpt/contacts.py'],{stdio:'inherit'})
