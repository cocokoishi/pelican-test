"""Resumable cosine-weighted contact occlusion, in Blender coordinates."""
from array import array
import hashlib
from math import tau, sqrt, cos, sin
import os
from pathlib import Path
from random import Random
from mathutils.bvhtree import BVHTree


def native(path, positions, triangles, samples, result):
    import ctypes
    runtime=ctypes.CDLL(path)
    address=ctypes.c_void_p
    n=ctypes.c_int
    runtime.create_visibility_scene.argtypes=[address,address,n,n,n]
    runtime.create_visibility_scene.restype=address
    runtime.bake_range.argtypes=[address,address,address,n,n]
    runtime.bake_range.restype=n
    runtime.free_visibility_scene.argtypes=[address]
    runtime.free_visibility_scene.restype=None
    p=positions.buffer_info()[0]
    sky=runtime.create_visibility_scene(p,triangles.buffer_info()[0],len(result),len(triangles)//3,samples)
    if not sky:
        raise RuntimeError('Could not create Embree acceleration structure')

    def gather(first, end):
        code=runtime.bake_range(sky,p,result.buffer_info()[0],first,end)
        if code:
            raise RuntimeError('Embree error '+str(code))
    return gather, lambda: runtime.free_visibility_scene(sky)


def portable(verts, normals, faces, shifts, samples, result):
    tree=BVHTree.FromPolygons(verts,faces,all_triangles=True)

    def gather(first, end):
        for i in range(first,end):
            p,n=verts[i],normals[i]
            T=n.orthogonal().normalized()
            B=n.cross(T)
            h=p+n*.0012
            a=shifts[i]
            occlusion=0
            for j in range(samples):
                d=(j+.5)/samples
                e=n*sqrt(1-d)+sqrt(d)*(T*cos(a)+B*sin(a))
                a+=2.39996323
                ray=tree.ray_cast(h,e,.49)
                if ray[3] is not None:
                    occlusion+=1-sqrt(ray[3]/.49)
            result[i]=min(1,max(.12,1-occlusion/samples))
    return gather, lambda: None


def hemisphere(verts, normals, faces, samples, directory, prefix, log):
    rng=Random(42)
    shifts=[rng.uniform(0,tau) for _ in verts]
    positions=array('f')
    for p,n,a in zip(verts,normals,shifts):
        positions.extend((*p,*n,*n.orthogonal().normalized(),a))
    triangles=array('I',(i for face in faces for i in face))
    assert triangles.itemsize==positions.itemsize==4
    path=os.environ.get('VERTIGO_EMBREE')
    method='embree4' if path else 'mathutils'
    signature=hashlib.sha256(b'cosine-v1')
    signature.update(positions)
    signature.update(triangles)
    key=f'{prefix}-{method}-{samples}-{signature.hexdigest()[:24]}.ao'
    cache=directory/key
    result=array('f')
    if cache.exists():
        data=cache.read_bytes()
        if len(data)%4==0 and len(data)<=4*len(verts):
            result.frombytes(data)
    count=len(result)
    log(method, samples,'rays per vertex, cached',count,'of',len(verts))
    if count==len(verts):
        return result
    result.extend([1.]*(len(verts)-count))
    if path:
        gather,release=native(path,positions,triangles,samples,result)
    else:
        gather,release=portable(verts,normals,faces,shifts,samples,result)
    step=16384 if path else 8192
    temp=cache.with_suffix('.partial')
    try:
        for first in range(count,len(verts),step):
            end=min(first+step,len(result))
            gather(first,end)
            temp.write_bytes(result[:end].tobytes())
            temp.replace(cache)
            log('AO',end)
    finally:
        release()
    return result
