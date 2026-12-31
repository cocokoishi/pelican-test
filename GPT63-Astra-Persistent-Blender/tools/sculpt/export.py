"""Generate a Blender scene and a compact rest mesh with a two-influence rig."""
import os
import sys
import argparse
import struct
import json
import time
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio import *
from occlusion import hemisphere
import bicycle

args=argparse.ArgumentParser()
lighting=args.add_mutually_exclusive_group()
lighting.add_argument('--samples',type=int,default=0)
lighting.add_argument('--reuse-ao',action='store_true')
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
    ao=hemisphere(verts,normals,faces,cfg.samples,directory,prefix,log)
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
if cfg.reuse_ao:
    # Surface or material changes leave occlusion intact. Check every face,
    # quantized position and normal before borrowing the old byte values.
    cache=(directory/(prefix+'.raw')).read_bytes()
    assert len(cache)==20*len(verts)+12*len(faces),'Cached mesh dimensions changed'
    for i,(p,n) in enumerate(zip(verts,normals)):
        assert struct.unpack_from('<hhh',cache,i*20)==(pos(p.x),pos(p.z),pos(-p.y)),'Cached position changed'
        assert struct.unpack_from('<bbb',cache,i*20+8)==(sn(n.x),sn(n.z),sn(-n.y)),'Cached normal changed'
    for j,face in enumerate(faces):
        assert struct.unpack_from('<III',cache,len(verts)*20+12*j)==face,'Cached topology changed'
    ao=[cache[i*20+11]/255 for i in range(len(verts))]
    log('reused',len(ao),'verified occlusion values')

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
