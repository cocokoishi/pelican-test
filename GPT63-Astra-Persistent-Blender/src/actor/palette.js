// The last row is always [0,0,0,1]. Use three vec4s per joint so the
// full rig fits WebGL 2 devices with 256 vertex uniform vectors, including
// the matrices for the camera, instance and shadow passes.
export function skinPalette(matrices){
  const value=new Float32Array(matrices.length*12)
  function write(){
    let k=0
    for(let i=0;i<matrices.length;i++){
      const m=matrices[i].elements
      for(let j=0;j<3;j++){
        value[k++]=m[j]
        value[k++]=m[j+4]
        value[k++]=m[j+8]
        value[k++]=m[j+12]
      }
    }
  }
  write()
  return {value,write}
}

export const skinTransform=`
uniform vec4 jointRows[JOINT_COUNT*3];
mat4 joint(int idx){
  int k=3*idx;
  return transpose(mat4(jointRows[k],jointRows[k+1],jointRows[k+2],vec4(0.,0.,0.,1.)));
}
`
