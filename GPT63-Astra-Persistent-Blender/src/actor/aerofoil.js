import {Matrix4,Vector3} from 'three'

// The aileron hinge is swept slightly aft and climbs with wing dihedral.
// All pivots are in the undisturbed space of the loft in airmail.py.
const tmp=new Matrix4()
const rudder=new Vector3(0,1,0),elevator=new Vector3(0,0,1)
const surfaces=[]
for(const side of [-1,1])for(const upper of [false,true]){
  const span=upper?1.863:1.592,c=upper?.553:.481
  const slope=upper?.033:.054
  const sweep=-.082+.746*.045*c
  const point=[(upper?.609:.311)-.746*c,(upper?.384:-.151)+.003]
  const axis=new Vector3(sweep*side/span,slope*side,1).normalize()
  surfaces.push({name:'aileron'+(upper?'U':'L')+side,side,axis,point})
}
function pivot(m,axis,x,y,angle){
  m.makeRotationAxis(axis,angle)
  m.multiply(tmp.makeTranslation(-x,-y,0))
  m.elements[12]+=x
  m.elements[13]+=y
}
export function articulatePlane(bone,{phase=0,roll=0,pitch=0,yaw=0}){
  for(const {name,side,axis,point} of surfaces){
    pivot(bone[name],axis,point[0],point[1],roll*side)
  }
  pivot(bone.rudder,rudder,-1.421,.054,yaw)
  pivot(bone.waterRudder,rudder,-1.154,-.673,yaw)
  pivot(bone.elevator,elevator,-1.421,.054,pitch)
  bone.propeller.makeRotationX(phase)
}
