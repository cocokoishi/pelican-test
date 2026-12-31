"""Generate a Blender scene and a compact rest mesh with a two-influence rig."""
import os
import sys
import argparse
import struct
import json
import time
from pathlib import Path
from random import Random
sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio import *
from mathutils.bvhtree import BVHTree
import bicycle

args=argparse.ArgumentParser()
args.add_argument('--samples',type=int,default=0)
args.add_argument('--save',action='store_true')
args.add_argument('--bike',action='store_true')
subjects=args.add_mutually_exclusive_group()
subjects.add_argument('--plane',action='store_true')
subjects.add_argument('--whale',action='store_true')
subjects.add_argument('--dolphin',action='store_true')
cfg=args.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
start=time.time()
directory=Path(__file__).resolve().parents[2]/'.work'
directory.mkdir(exist_ok=True)

def log(*a): print('%.2fs'%(time.time()-start),*a,flush=True)
prefix='model'
if cfg.dolphin:
    prefix='dolphin'
    import tursiops
    tursiops.make()
elif cfg.plane:
    prefix='plane'
    import airmail
    airmail.make()
elif cfg.whale:
    prefix="whale"
    import mysticete
    mysticete.make()
else:
    bicycle.make()
    if not cfg.bike:
        import pelican
        pelican.make()

objects=build()
verts=[]
faces=[]
normals=[]
attributes=[]
groups=[]
for i,(ob,data) in enumerate(objects):
    m=ob.data
    m.calc_loop_triangles()
    offset=len(verts)
    groups.append((ob.name,offset,len(m.vertices),len(faces),len(m.loop_triangles)))
    assert len(m.vertices)==len(data)
    verts.extend(v.co.copy() for v in m.vertices)
    normals.extend(v.normal.copy() for v in m.vertices)
    attributes.extend(data)
    faces.extend(tuple(v+offset for v in f.vertices) for f in m.loop_triangles)
log('model',len(verts),'vertices,',len(faces),'faces,',len(JOINTS),'joints')
ao=[1.0]*len(verts)
if cfg.samples:
    tree=BVHTree.FromPolygons(verts,faces,all_triangles=True)
    rng=Random(42)
    for i,(p,n) in enumerate(zip(verts,normals)):
        # Cosine-weighted hemisphere, with a stable per-vertex Cranley shift.
        T=n.orthogonal().normalized()
        B=n.cross(T)
        h=p+n*.0012
        a=rng.uniform(0,TAU)
        occlusion=0
        for j in range(cfg.samples):
            d=(j+.5)/cfg.samples
            e=n*sqrt(1-d)+sqrt(d)*(T*cos(a)+B*sin(a))
            a+=2.39996323
            ray=tree.ray_cast(h,e,.49)
            if ray[3] is not None: occlusion+=1-sqrt(ray[3]/.49)
        ao[i]=clamp(1-occlusion/cfg.samples,.12,1)
        if i%50000==0:log('AO',i)
    # One-ring bilateral denoise within, never across, individual pieces.
    weights=[0.0]*len(verts)
    values=[0.0]*len(verts)
    for a,b,c in faces:
        for v,w in ((a,b),(b,c),(c,a)):
            factor=max(0,normals[v].dot(normals[w]))**2
            values[v]+=ao[w]*factor
            values[w]+=ao[v]*factor
            weights[v]+=factor;weights[w]+=factor
    ao=[mix(a,v/w,.63) if w>0 else a for a,w,v in zip(ao,weights,values)]
    log('occlusion ready')

def u8(x):return max(0,min(255,round(x*255)))
def sn(x):return round(clamp(x,-1,1)*127)
def pos(x):
    assert abs(x)<3.2,x
    return round(x*10000)
header={'count':len(verts),'triangles':len(faces),'joints':JOINTS,'materials':MATS,'groups':groups}
(directory/(prefix+'.json')).write_text(json.dumps(header,ensure_ascii=False,indent=2))
with (directory/(prefix+'.raw')).open('wb') as f:
    for i,(p,n,light,data) in enumerate(zip(verts,normals,ao,attributes)):
        rgb,m,j,h,w,u,v=data
        f.write(struct.pack('<hhhBBbbbBBBBBBBBB',pos(p.x),pos(p.z),pos(-p.y),m,j,
              sn(n.x),sn(n.z),sn(-n.y),u8(light),*(round(clamp(channel,0,255)) for channel in rgb),
              h,u8(w),u8(u),u8(v),0))
    for a,b,c in faces:
        f.write(struct.pack('<III',a,b,c))
log('exported')
if cfg.save:
    from atelier import exhibit
    exhibit(objects,groups,ao,directory)
