"""Use the Blender triangle BVH to verify that both hands lift off cleanly."""
from mathutils.bvhtree import BVHTree
from mathutils import Vector, Matrix
from pathlib import Path
import json
import struct

root=Path(__file__).resolve().parents[2]/'.work'
meta=json.loads((root/'model.json').read_text())
data=(root/'model.raw').read_bytes()
frames=json.loads((root/'grips.json').read_text())

def read_group(name):
    item=next(a for a in meta['groups'] if a[0].endswith(name))
    _,start,n,f0,triangles=item
    verts=[]
    for idx in range(start,start+n):
        x,y,z,a,b,w=struct.unpack_from('<hhhxB7xBB',data,idx*20)
        verts.append((Vector((.0001*x,.0001*y,.0001*z)),a,b,w/255))
    faces=[]
    for face in range(f0,f0+triangles):
        tri=struct.unpack_from('<III',data,meta['count']*20+face*12)
        faces.append(tuple(i-start for i in tri))
    # Exclude the folded portion against the back.
    if name.startswith('wing'):
        faces=[f for f in faces if max(verts[i][0].x for i in f)>.153]
        order=sorted({v for f in faces for v in f})
        lookup={k:j for j,k in enumerate(order)}
        faces=[tuple(lookup[v] for v in f) for f in faces]
        verts=[verts[k] for k in order]
    def pose(bones):
        world=[(bones[a]@p).lerp(bones[b]@p,w) if w else bones[a]@p for p,a,b,w in verts]
        tree=BVHTree.FromPolygons(world,faces,all_triangles=True)
        return name,tree,world,faces
    return pose

cockpit=[read_group(key) for key in ['cockpit','turned bell','sprung striker','cyclometer']]
primaries=[read_group(key) for key in ['wing R','wing L','folded primaries R',
                                       'folded primaries L','bell alula']]
problems=0
minima={}
for turn,open_amount,pose in frames:
    m=[Matrix([a[i:i+4] for i in (0,4,8,12)]).transposed() for a in pose]
    targets=[group(m) for group in cockpit]
    for group in primaries:
        name,tree,verts,faces=group(m)
        for obj,other,_,_ in targets:
            hits=tree.overlap(other)
            if hits:
                pos=verts[faces[hits[0][0]][0]]
                print('Intersection',turn,open_amount,name,obj,len(hits),pos,flush=True)
                problems+=1
            if open_amount==0 and ((name=='bell alula' and obj=='sprung striker')
                    or ('primaries' in name and obj=='cockpit')):
                gap=min(other.find_nearest(v)[3] for v in verts)
                minima[(turn,name)]=round(gap*1000,4)
print('Nearest vertex to hardware in millimetres',minima,flush=True)
assert all(0<d<.6 for d in minima.values()),'hand loses contact'
assert not problems,str(problems)+' intersections'
print(len(frames),'two-wing poses clear')
