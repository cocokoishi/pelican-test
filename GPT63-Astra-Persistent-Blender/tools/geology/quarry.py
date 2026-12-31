"""Build eroded landforms and integrate diffuse accessibility on each vertex."""
from pathlib import Path
import ctypes as c, json, sys, time
import numpy as np
from scipy import ndimage as ndi
from skimage.measure import marching_cubes
from fast_simplification import simplify

work = Path('.work/quarry')
lib = c.CDLL(str(work/'stone.so'))
array = np.ctypeslib.ndpointer(dtype=np.float32,flags="C_CONTIGUOUS")
lib.sample.argtypes = [array,array,array]+5*[c.c_int]
lib.sample.restype = None

# Atlas of nominal shapes. In the scene each master has its own matrix, so
# identical joints can appear as thin needles or low, flat headlands.
landforms = [
  ('stack0',0,118),('stack1',0,236),('stack2',0,451),('stack3',0,763),
  ('table0',1,701),('table1',1,913),
  ('isle0',2,336),('isle1',2,219),('isle2',2,607),
  ('spire',3,499),('arch',4,887),
  ('boulder0',5,164),('boulder1',5,538),('boulder2',5,116)
]
def prepare(kind,seed):
    origin,limit,pitch=(
      ((-1.445,-.22,-1.445),(1.445,1.361,1.445),.0168),
      ((-1.445,-.22,-1.445),(1.445,1.361,1.445),.0168),
      ((-1.542,-3.237,-1.542),(1.542,.17,1.542),.0191),
      ((-1.542,-7.39,-1.542),(1.542,.17,1.542),.0277),
      ((-1.898,-.22,-.937),(1.898,2.028,.937),.0147),
      ((-1.154,-1.14,-1.31),(1.154,1.14,1.31),.0412)
    )[kind]
    start=np.array(origin,dtype='f')
    end=np.array(limit,dtype='f')
    scale=np.array([1.,.671 if kind<2 else 1.,1.],dtype='f')*pitch
    n=np.ceil((end-start)/scale).astype(int)+1
    sdf=np.empty(shape=n,dtype='f')
    lib.sample(sdf,start,scale,*n,kind,seed)
    sdf=ndi.gaussian_filter(sdf,.513,mode='nearest')
    # Seal the bottom, keep only the parent island and adjacent outcrops.
    for i in range(3):
        s=sdf.swapaxes(0,i)
        s[[0,-1]]=np.maximum(.01,s[[0,-1]])
    label,count=ndi.label(sdf<0)
    num=np.bincount(label.ravel())
    sdf[(num<max(24,num.max()*.000034))[label]]=.05
    del label
    pos,idx,_,_=marching_cubes(sdf,0.,spacing=scale,allow_degenerate=False)
    return sdf,start,scale,pos+start,idx

def normalise(v):
    return v/np.maximum(1.e-7,np.linalg.norm(v,axis=1))[:,None]

def probe(field,coords):
    return ndi.map_coordinates(field,coords.T,order=1,mode='constant',cval=.85,
        prefilter=False)

def shade(sdf,origin,scale,p,ids,kind):
    coord=(p-origin)/scale
    gradients=[]
    for axis in range(3):
        q=np.gradient(sdf,axis=axis)/scale[axis]
        gradients.append(probe(q,coord))
    grad=normalise(np.column_stack(gradients))
    # Recompute a second normal from the final triangles. It stops the
    # reduction from losing the silhouette lighting on steep, narrow ridges.
    a,b,d=p[ids].transpose(1,0,2)
    cr=normalise(np.cross(b-a,d-a))
    if np.sum(cr*grad[ids[:,0]])<0:
        ids[:,[1,2]]=ids[:,[2,1]]
        cr*=-1
    n=np.zeros_like(p)
    for t in ids.T: np.add.at(n,t,cr)
    n=normalise(grad*.69+.31*normalise(n))
    n[np.linalg.norm(n,axis=1)<.015]=[0,1,0]
    # Integrate visibility using cosine-weighted directions. Six distances
    # give the narrow cracks and the larger overhangs different radii.
    rng=np.random.default_rng(1198)
    x=normalise(np.cross(n,np.where((abs(n[:,2])>.93)[:,None],[1.,0,0],[0.,0,1.])))
    z=np.cross(n,x)
    spin=rng.random(len(n))*np.pi*2
    accum=np.zeros(len(n),dtype='f')
    rays=30
    for ray in range(rays):
        phi=spin+ray*2.3999632
        r=np.sqrt((ray+.5)/rays)
        direction=normalise(x*(r*np.cos(phi))[:,None]+z*(r*np.sin(phi))[:,None]+n*np.sqrt(1-r*r))
        vis=np.ones(len(n))
        for d,weight in ((.019,.85),(.047,1.),(.095,.93),(.194,.866),(.387,.717),(.756,.56),(1.212,.38)):
            delta=(n*.0084+direction*d)/scale
            inside=probe(sdf,coord+delta)
            dark=weight*np.clip(-inside/(.008+.041*d)+.33,.0,1.)
            vis=np.minimum(vis,1.-dark)
        accum+=vis
    ao=accum/rays
    # Shape-dependent base mask. Water, grass, lichen and rust stains are
    # layered in the scene shader at world scale, after the instance transform.
    root=(p[:,1] if kind!=4 else p[:,1]*.733)
    if kind==2 or kind==3: root=root+1.
    turf=np.clip(.5+(root-.86)*3.1+.826*(n[:,1]-.753),0,1) if kind!=5 else np.zeros(len(n))
    turf*=np.clip(1.53*(n[:,1]-.154),.0,1.)
    return n,ao,turf

def produce(name,kind,seed):
    t=time.time()
    dest=work/(name+'.raw')
    if dest.exists() and '--force' not in sys.argv:
        return
    field,origin,scale,p,faces=prepare(kind,seed)
    print(name,'input grid',field.shape,len(faces),round(time.time()-t,1),'s',flush=True)
    target=[(31000,4200,796),(31000,4200,796),(44200,6000,940),(37500,5800,1154),
            (53700,7800,1250),(1540,358,82)][kind]
    p,ids=simplify(p,faces.astype('i'),target_count=min(int(len(faces)*.89),target[0]),agg=6.8)
    p=p.astype('f')
    ids=ids.astype('i')
    ns,ao,turf=shade(field,origin,scale,p,ids,kind)
    assert np.all(np.isfinite(ns)) and np.all(np.isfinite(p))
    head=[name,len(p),len(ids),kind,target]
    cache=work/(name+'.partial')
    with cache.open('wb') as f:
        f.write((json.dumps(head)+'\n').encode())
        f.write(np.column_stack([p,ns,ao,turf]).astype('<f').tobytes())
        f.write(ids.astype('<u4').tobytes())
    cache.replace(dest)
    print(name,len(p),'vertices. AO',np.round(np.percentile(ao,[1,50,95]),3),
        'range',p.min(axis=0).round(3),p.max(axis=0).round(3),round(time.time()-t,1),'s',flush=True)

if __name__=='__main__':
    for t in landforms:
        if len(sys.argv)==1 or '--all' in sys.argv or t[0] in sys.argv[1:]:
            produce(*t)
