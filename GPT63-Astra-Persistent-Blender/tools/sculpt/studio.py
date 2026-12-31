"""Small lofting workshop. Build in the bike's frame, then convert to Blender Z-up."""
from math import pi, sin, cos, sqrt, atan2, exp, acos, floor
from mathutils import Vector as V, Matrix
from bisect import bisect_right
import bpy, bmesh
from collections import OrderedDict

X, Y, Z = V((1,0,0)), V((0,1,0)), V((0,0,1))
TAU = 2*pi
ORIGIN = V((0,0,0))
PARTS = OrderedDict()
JOINTS = ['root']
MATS = ['paint', 'down', 'feather', 'brass', 'chrome', 'tyre', 'leather', 'velvet',
        'silk', 'beak', 'eye', 'glass', 'light', 'pupil', 'sole', 'thread', 'rim',
        'pouch','skin','horn','vane','filament','scale','iris','eyelid','seam','web','claw','toescale','link','roller','quicklink','headlamp','tread','gum','transfer','tape','bell','badge','dial','spoke','nipple']
BONE = 'root'
GROUP = ''
DETAIL = 1
def section(title,bone=None):
    global GROUP,BONE
    if bone is not None: BONE=bone
    GROUP=title
    if GROUP not in PARTS: PARTS[GROUP]=([],[],[])

def joint_id(name):
    if name not in JOINTS: JOINTS.append(name)
    return JOINTS.index(name)

def clamp(f,lo=0,hi=1): return max(lo,min(hi,f))
def mix(a,b,t): return a*(1-t)+b*t
def smooth(a,b,x):
    t=clamp((x-a)/(b-a))
    return t*t*(3-2*t)
def col(c):
    if isinstance(c,str): c=int(c,16)
    if isinstance(c,int): return (c>>16,(c>>8)&255,c&255)
    return c
def tint(a,b,u): return tuple(mix(x,y,u) for x,y in zip(col(a),col(b)))
def ramp(*stops):
    def get(u):
        if u<=stops[0][0]: return col(stops[0][1])
        for (u0,a),(u1,b) in zip(stops,stops[1:]):
            if u<=u1:return tint(a,b,(u-u0)/(u1-u0))
        return col(stops[-1][1])
    return get

def add(pts,faces,dye,mat,bone=None):
    vertices,polys,data=PARTS[GROUP]
    base=len(vertices)
    mid=MATS.index(mat)
    if bone is None: bone=BONE
    for p,u,v in pts:
        c=col(dye(p,u,v) if callable(dye) else dye)
        skin=bone(p,u,v) if callable(bone) else bone
        if isinstance(skin,str):skin=(skin,skin,0)
        data.append((c,mid,joint_id(skin[0]),joint_id(skin[1]),clamp(skin[2]),u,v))
        vertices.append((p.x,-p.z,p.y))
    polys.extend(tuple(i+base for i in face) for face in faces)

def profile(rows):
    xs=[r[0] for r in rows]
    def sample(x):
        j=clamp(bisect_right(xs,x)-1,0,len(rows)-2)
        xa,xb=xs[j:j+2]
        u=clamp((x-xa)/(xb-xa))
        a,b,c,d=rows[max(0,j-1)],rows[j],rows[j+1],rows[min(len(rows)-1,j+2)]
        l=u*(1-u)**2*(xb-xa)/(c[0]-a[0])
        r=-u*u*(1-u)*(xb-xa)/(d[0]-b[0])
        t=u*u*(3-2*u)
        return tuple(mix(B,C,t)+l*(C-A)+r*(D-B) for A,B,C,D in zip(a[1:],b[1:],c[1:],d[1:]))
    return sample

def spline(pts,t):
    """Centrally differenced cubic Hermite, clamped endpoints."""
    k=min(int(t*(len(pts)-1)),len(pts)-2)
    u=t*(len(pts)-1)-k
    a,b,c,d=pts[max(0,k-1)],pts[k],pts[k+1],pts[min(k+2,len(pts)-1)]
    return tuple(B+(C-A+(2*A-5*B+4*C-D+(3*(B-C)+D-A)*u)*u)*(.5*u)
                 for A,B,C,D in zip(a,b,c,d))
def path(pts,n):
    return [V(spline(pts,i/n)) for i in range(n+1)]
def asV(v): return v if isinstance(v,V) else V(v)
def perp(d,hint=None):
    e=V(hint) if hint is not None else (Z if abs(d.z)<.97 else X)
    return (e-d*e.dot(d)).normalized()
def sweep(rings,dye,mat='paint',bone=None,loop=False):
    n,m=len(rings),len(rings[0])
    faces=[]
    for i in range(n if loop else n-1):
        a=i*m;b=(i+1)%n*m
        for j in range(m):
            k=(j+1)%m
            faces.append((a+j,a+k,b+k,b+j))
    if not loop:
        faces.append(tuple(reversed(range(m))))
        faces.append(tuple(range((n-1)*m,n*m)))
    add([v for r in rings for v in r],faces,dye,mat,bone)

def loft(axis,profile,dye,mat='paint',n=32,steps=3,bone=None,warp=None,shape=1):
    """Profiles are distance along axis, two offsets and two section radii."""
    rings=[]
    k=(len(profile)-1)*steps
    for i in range(k+1):
        u=i/k
        l,a,b,ra,rb=spline(profile,u)
        ring=[]
        for j in range(n):
            v=j/n;theta=TAU*v;f,g=cos(theta),sin(theta)
            if shape!=1:
                f=(1 if f>0 else -1)*abs(f)**shape
                g=(1 if g>0 else -1)*abs(g)**shape
            q=(l,a+f*max(.0002,ra),b+g*max(.0002,rb))
            p=V(q if axis=='x' else (q[1],q[0],q[2]) if axis=='y' else (q[1],q[2],q[0]))
            ring.append((warp(p,u,v) if warp else p,u,v))
        rings.append(ring)
    sweep(rings,dye,mat,bone)

def oval(center,radii,dye,mat='paint',tilt=0,n=24,k=12,bone=None,orient=None,warp=None):
    p=asV(center)
    R=orient if orient is not None else Matrix.Rotation(tilt,3,'Z')
    def star(u,v):
        a=TAU*v;b=(pi-.018)*(u-.5)
        d=V((cos(a)*cos(b)*radii[0],sin(b)*radii[1],sin(a)*cos(b)*radii[2]))
        q=p+R@d
        return (warp(q,u,v) if warp else q,u,v)
    sweep([[star(i/k,j/n) for j in range(n)] for i in range(k+1)],dye,mat,bone)

def tube(controls,r,dye,mat='paint',n=10,steps=1,bone=None,wide=None,flatten=1,loop=False,warp=None):
    pts=path(controls,steps*(len(controls)-1)) if steps>1 else [asV(p) for p in controls]
    rings=[]
    last=None
    for i,p in enumerate(pts):
        t=(pts[(i+1)%len(pts)]-pts[i-1] if loop else
           pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)]).normalized()
        if last is None: d=perp(t,wide)
        else: d=last.rotation_difference(t)@d
        last=t
        e=t.cross(d)
        u=i/(len(pts)-1)
        radius=r(u) if callable(r) else r
        flat=flatten(u) if callable(flatten) else flatten
        ring=[]
        for j in range(n):
            v=j/n
            q=p+radius*(d*cos(v*TAU)+flat*e*sin(v*TAU))
            ring.append((warp(q,u,v) if warp else q,u,v))
        rings.append(ring)
    sweep(rings,dye,mat,bone,loop)

def hoop(center,r,rim,dye,mat='paint',axis=Z,k=48,n=8,bone=None,flat=1,ang=(0,TAU),warp=None):
    p=asV(center);w=asV(axis).normalized()
    a=perp(w,X if abs(w.x)<.97 else Y);b=w.cross(a)
    loop=abs(ang[1]-ang[0]-TAU)<.0001
    rings=[]
    for i in range(k if loop else k+1):
        u=i/k;t=mix(*ang,u)
        h=a*cos(t)+b*sin(t)
        ring=[]
        for j in range(n):
            v=j/n
            q=p+h*(r+rim*cos(TAU*v))+w*rim*flat*sin(TAU*v)
            ring.append((warp(q,u,v) if warp else q,u,v))
        rings.append(ring)
    sweep(rings,dye,mat,bone,loop)

def rod(a,b,r,dye,mat='paint',n=12,bone=None,bevel=.12):
    a,b=asV(a),asV(b)
    w=b-a;t=w.normalized()
    d=perp(t);e=t.cross(d)
    ba,bb=r if isinstance(r,tuple) else (r,r)
    h=min(ba,bb)*bevel
    f=min(.18,h/w.length)
    rings=[]
    pairs=[(0,ba-h),(f,ba),(1-f,bb),(1,bb-h)] if h else [(0,ba),(1,bb)]
    for u,R in pairs:
        p=a+w*u
        rings.append([(p+R*(d*cos(TAU*j/n)+e*sin(TAU*j/n)),u,j/n) for j in range(n)])
    sweep(rings,dye,mat,bone)
def disc(p,t,r,l,c,mat='paint',n=16,bone=None,bevel=.12):
    p=asV(p);d=asV(t).normalized()*(.5*l)
    rod(p-d,p+d,r,c,mat,n,bone,bevel)
def bead(p,r,c,mat='paint',bone=None,n=10):
    oval(p,(r,r,r),c,mat,n=n,k=max(5,n//2),bone=bone)

def feather(points,r,dye,wide,flat=.22,bone=None,k=9,n=10,ridge=.14):
    # Cambered blade, slightly cupped toward the rachis.
    pts=path(points,k)
    rings=[]
    for i,p in enumerate(pts):
        t=(pts[min(i+1,k)]-pts[max(0,i-1)]).normalized()
        d=perp(t,wide); e=t.cross(d)
        u=i/k
        rr=r*(.028+.98*sin(pi*(.17+.83*u))**.58)
        ring=[]
        for j in range(n):
            v=j/n;w=cos(v*TAU)
            q=p+d*(rr*w)+e*(rr*(sin(TAU*v)*flat+ridge*(1-w*w)))
            ring.append((q,u,.5+.5*w))
        rings.append(ring)
    sweep(rings,dye,'feather',bone)

def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    objs=[]
    for name,(verts,faces,attributes) in PARTS.items():
        if not verts: continue
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(verts,[],faces)
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(mesh);bm.free()
        for f in mesh.polygons:f.use_smooth=True
        mesh.update()
        ob=bpy.data.objects.new(name,mesh)
        scene.collection.objects.link(ob)
        objs.append((ob,attributes))
    bpy.context.view_layer.update()
    return objs
