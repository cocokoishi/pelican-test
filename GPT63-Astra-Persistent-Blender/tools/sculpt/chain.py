"""An open bicycle chain drive with common tangent runs and indexed links."""
from studio import *

teeth,rear_teeth,N=54,15,108
front=V((-.118,.428,.098))
rear=V((-.775,.460,.098))
offset=front-rear
tilt=atan2(offset.y,offset.x)
span=offset.length
# Solve the total pitch length with a whole, even number of links.
pitch=.018
for _ in range(38):
    R=pitch*teeth/TAU
    r=pitch*rear_teeth/TAU
    alpha=acos((r-R)/span)
    run=sqrt(span**2-(R-r)**2)
    rear_arc=r*(TAU-2*alpha)
    front_arc=R*2*alpha
    length=rear_arc+front_arc+2*run
    pitch=length/N
rear_clock=tilt+alpha+pi/rear_teeth
front_clock=tilt-alpha-(rear_arc+run)/R+pi/teeth

def arc(origin,radius,a):
    return origin+V((radius*cos(a),radius*sin(a),0))
def chain_at(distance):
    d=distance%length
    if d<rear_arc:return arc(rear,r,tilt+alpha+d/r)
    d-=rear_arc
    if d<run:return arc(rear,r,tilt-alpha).lerp(arc(front,R,tilt-alpha),d/run)
    d-=run
    if d<front_arc:return arc(front,R,tilt-alpha+d/R)
    d-=front_arc
    return arc(front,R,tilt+alpha).lerp(arc(rear,r,tilt+alpha),d/run)

def plate(a,b,side,height,tone,metal):
    d=(b-a).normalized()
    up=Z.cross(d)
    points=[]
    for dz,rad in [(-.00119,.0057),(.0004,.00625),(.00119,.00577)]:
        ring=[]
        for end in range(2):
            start=a if end==0 else b
            for j in range(7):
                theta=pi*(.5+end+j/6)
                p=start+d*(rad*cos(theta))+up*(rad*sin(theta))
                ring.append((p+Z*(side*height+dz),0,j/6))
            m=a.lerp(b,.5)+up*(rad*.674*(1 if end else -1))
            ring.append((m+Z*(side*height+dz),0,.5))
        points.append(ring)
    sweep(points,tone,metal)

def make():
    name='Swift • articulated roller chain'
    section(name,'root')
    attrs=PARTS[name][2]
    for i in range(N):
        start=len(attrs)
        a=chain_at(i*pitch);b=chain_at((i+1)*pitch)
        top=i%2==0
        tone=0xb48a48 if i==2 else 0x545354 if top else 0x7f8184
        metal='quicklink' if i==2 else 'link'
        for s in [-1,1]:
            plate(a,b,s,.0091 if top else .0066,tone,metal)
        disc(a,Z,.00493,.0116,0x86888c,'roller',n=9,bevel=0)
        disc(a,Z,.00343,.0221,0xe4be75,'roller',n=9,bevel=0)
        disc(a+.01129*Z,Z,.00167,.00065,0x545660,'link',n=7,bevel=0)
        for j in range(start,len(attrs)):
            color,m,h,k,w,u,v=attrs[j]
            attrs[j]=(color,m,h,k,w,i/255,v)
