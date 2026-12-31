"""A clamp, a cast housing and a convex crystal above the left handlebar."""
from studio import *

gold=0xe3a148
gilt=0xffdc87
bronze=0x8c5123
navy=0x142d3e
steel=0x587387
silver=0xe5ecec
hub=V((.645,1.243,-.108))
C=V((.636,1.322,-.108))
N=V((-.682,.73135,0)).normalized()
U=N.cross(Z)

def make():
    section('Swift • cyclometer','steer')
    disc(hub,Z,.025,.021,navy,'paint',32)
    for s in [-1,1]:
        hoop(hub+Z*s*.008,.0243,.00147,gold,'brass',axis=Z,k=35,n=6)
    rod(hub,C-N*.033,(.014,.018),steel,'chrome',18)
    disc(C-N*.036,Z,.019,.049,navy,'paint',24)
    for s in [-1,1]:
        q=C-N*.036+Z*.025*s
        disc(q,Z,.01,.005,gold,'brass',15)
        disc(q+Z*.0028*s,Z,.0061,.0027,silver,'chrome',6)
    # A flexible drive cable passes from the back along the front brake line.
    tube([C-N*.024+U*.015,(.706,1.289,-.089),(.781,1.272,-.056),
          (.808,1.232,-.050),(.761,1.121,-.047),(.628,1.019,-.043),
          (.573,.947,-.04)],.0032,navy,'tyre',n=8,steps=6)
    disc(C-N*.030+U*.015,N,.007,.02,gold,'brass',8)
    disc(C-N*.021,N,(.036,.0557),.021,navy,'paint',64)
    hoop(C-N*.022,.045,.00234,bronze,'brass',axis=N,k=60,n=6)
    disc(C-N*.0108,N,.0565,.0167,navy,'paint',72)
    hoop(C-N*.014,.0561,.00136,gold,'brass',axis=N,k=80,n=8)
    disc(C-N*.0065,N,.05776,.0097,gold,'brass',80,bevel=.034)
    for i in range(88):
        a=TAU*i/88
        q=C+(U*cos(a)+Z*sin(a))*.05775
        disc(q-N*.0065,N,.000774,.0063,bronze,'brass',5)
    hoop(C-N*.002,.0544,.00425,gilt,'brass',axis=N,k=91,n=11,flat=.681)
    hoop(C-N*.0002,.051,.00154,navy,'tyre',axis=N,k=88,n=8)
    hoop(C-N*.00046,.0499,.001,gold,'brass',axis=N,k=88,n=7)
    for i in range(4):
        a=TAU*(i+.5)/4
        q=C+(U*cos(a)+Z*sin(a))*.05464
        disc(q+N*.00088,N,.00243,.00135,bronze,'brass',12)
        disc(q+N*.00129,N,.00198,.00144,silver,'chrome',13)
        disc(q+N*.002,N,.001,.00031,navy,'chrome',6)
    # Air gap, inner silver lip, engraved scale, pointer and rolling drums
    # are evaluated below the surface in dial.js. The lens itself is curved.
    rings=[]
    for ix in range(15):
        t=ix/14
        r=.05012*(1.-.996*t)
        h=.00018+.00481*(1.-(r/.05012)**2)
        rings.append([(C+N*h+r*(U*sin(TAU*i/72)+Z*cos(TAU*i/72)),t,i/72) for i in range(72)])
    # Close the patch below the front lip with a thin rim and a back plate.
    rings.insert(0,[(p-N*.00185,u,v) for p,u,v in rings[0]])
    sweep(rings,0xf4ecd4,'dial')
