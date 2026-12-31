"""Aviator goggles. Curved glass, turned seats, vented cups, stitched keepers."""
from studio import *
from bicycle import gold,gilt,steel,coal,silver

buff=0xdca558
thread=0xf1b96f
brass=0xb87b34
chocolate=0x45241e
saddle=0x67311d
seal=0x211e1b


def stud(p,n,r=.0041):
    # Slotted set screw with a chamfered rim.
    a=perp(n,Y)
    disc(p,n,r*1.214,.0024,brass,'brass',12)
    disc(p+n*.00148,n,r,.00154,gilt,'brass',12)
    m=p+n*.00221
    rod(m-a*r*.659,m+a*r*.659,.00057,coal,'chrome',5,bevel=0)


def strap():
    section('Pip • saddle strap','head')
    def sample(u,h,side):
        a=.944+(TAU-1.888)*u
        c,s=cos(a),sin(a)
        x=.095+.245*c
        y=2.604+.091*c+.006*sin(2*a)
        z=.203*s
        slope=V((-.245*s,-.091*s+.012*cos(2*a),.203*c)).normalized()
        flat=perp(slope,Y)
        n=flat.cross(slope)
        return V((x,y,z))+flat*h+n*side
    rows=[]
    for i in range(121):
        u=i/120
        row=[]
        for j in range(24):
            t=TAU*j/24
            h=cos(t)
            side=sin(t)
            p=sample(u,.032*h,.00683*(1 if side>0 else -1)*abs(side)**.468)
            row.append((p,u,j/24))
        rows.append(row)
    sweep(rows,lambda p,u,v:tint(0x451d18,0x723825,.469+.228*sin(17*u)),'leather')
    for sign in [-1,1]:
        tube([sample(i/120,.031*sign,.0021) for i in range(121)],.002,0x8a4328,'leather',n=6)
        for i in range(116):
            p=sample((i+.093)/116,.025*sign,.0061)
            q=sample((i+.836)/116,.025*sign,.0061)
            rod(p,q,.00113,thread,'thread',n=5,bevel=0)

    for s in [-1,1]:
        # The eyelets are set in the leather, forward of the keeper.
        axis=Z*s
        def tab(x,h=0,z=0):
            return V((x,2.604+(x-.095)*.381+h,(.21+z-.969*(x-.095)**2)*s))
        bridge=[tab(x,0,.009) for x in [.023,.03,.082,.1,.133,.164,.184]]
        tube(bridge,lambda u:.025+.006*sin(pi*u),saddle,'leather',wide=Y,n=24,steps=5,flatten=.232)
        for x in [.017,.044,.071,.098]:
            p=tab(x,0,.015)
            disc(p,axis,.0046,.0025,0x210e0e,'leather',n=12)
            hoop(p,.0052,.00131,brass,'brass',axis=axis,k=12,n=6)
        for sign in (-1,1):
            for i in range(11):
                x=.028+i*.0095
                rod(tab(x,.021*sign,.012),tab(x+.0066,.021*sign,.012),
                    .00083,buff,'thread',n=5,bevel=0)
        loop=[]
        for u,h in [(.032,.023),(.032,-.023),(.035,-.031),(.044,-.035),
                    (.079,-.035),(.086,-.031),(.088,-.024),(.088,.024),
                    (.086,.031),(.079,.035),(.044,.035),(.035,.031)]:
            loop.append(tab(u,h,.014))
        tube(loop,.00392,gold,'brass',n=9,loop=True)
        rod(tab(.085,0,.018),tab(.045,0,.02),.00281,gilt,'brass',n=8)
        rod(tab(.045,0,.02),tab(.044,0,.014),.0024,gilt,'brass',n=8)
        disc(tab(.088,0,.013),V((-.381,1,0)),.00489,.039,0x90582b,'brass',n=12)
        # The temple plate carries the pilot's number and the wing seal.
        pivot=V((.144,2.629,s*.202))
        disc(pivot,axis,.0331,.033,0x723e28,'leather',n=32,bevel=.189)
        hoop(pivot+.012*axis,.029,.00313,chocolate,'leather',axis=axis,k=42,n=8)
        disc(pivot+.019*axis,axis,.0251,.008,brass,'brass',n=32)
        disc(pivot+.023*axis,axis,.0217,.0031,0x233743,'badge',n=42)
        hoop(pivot+.024*axis,.022,.00139,gilt,'brass',axis=axis,k=44,n=8)
        for a in [0,pi]:
            stud(pivot+axis*.017+.028*(X*cos(a)+Y*sin(a)),axis,.00264)


def lens(s):
    n=V((.61,.742,.353*s)).normalized()
    p=V((.206,2.7,.106*s))
    u=perp(n,Z*s)
    v=u.cross(n)*s
    def radial(t):return u*cos(t)+v*sin(t)
    def spun(profile,c,mat,detail=72,leather=False):
        rows=[]
        for j,(h,r) in enumerate(profile):
            row=[]
            for i in range(detail):
                a=TAU*i/detail
                width=r
                if leather:
                    width+=.00076*cos(19*a+.381*j)+.00057*sin(11*a-.91*j)+.00036*sin(41*a)
                q=p+n*h+radial(a)*width
                row.append((q,j/(len(profile)-1),i/detail))
            rows.append(row)
        sweep(rows,c,mat)
    section('Pip • cushion '+str(s),'head')
    spun([(-.053,.083),(-.051,.102),(-.044,.11),(-.034,.112),(-.027,.108),
          (-.025,.105),(-.021,.108),(-.011,.109),(-.004,.107),(.002,.101),(.003,.097)],
          lambda p,u,v:tint(0x391917,0x7e4030,.156+.586*u+.054*sin(23*v)),
          'leather',leather=True)
    hoop(p-n*.025,.106,.00263,0x331716,'leather',axis=n,k=76,n=7)
    hoop(p-n*.044,.108,.00221,0x8b4b27,'leather',axis=n,k=76,n=7)
    for j in range(61):
        a=TAU*j/61
        A=p-n*.014+.109*radial(a)
        B=p-n*.014+.109*radial(a+.081)
        rod(A,B,.00105,buff,'thread',5,bevel=0)
    section('Pip • ventilated bezel '+str(s),'head')
    spun([(-.003,.101),(-.002,.104),(.001,.105),(.004,.105),(.006,.102),(.007,.099),
          (.009,.099),(.01,.097),(.021,.097),(.023,.096),(.026,.093),(.026,.085)],
          brass,'brass',detail=96)
    for h,r,w,c in [(.001,.104,.00172,gold),(.006,.1,.00115,gilt),(.021,.0976,.00182,gold),
                    (.025,.0941,.00286,gilt),(.026,.089,.00123,0x715337)]:
        hoop(p+h*n,r,w,c,'brass',axis=n,k=84,n=8)
    hoop(p+.026*n,.0867,.0029,seal,'tyre',axis=n,k=84,n=8)
    # Small dark air passages face sideways into the gap between the lips.
    for j in range(32):
        a=TAU*(j+.5)/32
        r=radial(a)
        at=p+n*.0146+r*.097
        if j%4:
            disc(at,r,.00308,.0013,coal,'tyre',n=9,bevel=.138)
            hoop(at,r=.00318,rim=.00059,dye=0xd99b4d,mat='brass',axis=r,k=10,n=4)
        else:stud(at,r,.00362)
    # A spherical shell of known radius. The shader uses the local disk
    # coordinates for the contact line and the coating near the rolled seat.
    section('Pip • crown glass '+str(s),'head')
    rings=[]
    radius=.162
    for j in range(30):
        r=.0851*(1-.998*j/29)
        h=.0513-radius+sqrt(radius*radius-r*r)
        row=[]
        for i in range(88):
            a=i*TAU/88
            at=p+radial(a)*r+n*h
            row.append((at,.5+.499*r/.0851*cos(a),.5+.499*r/.0851*sin(a)))
        rings.append(row)
    sweep(rings,0x366e7a,'glass')


def make():
    strap()
    for s in [-1,1]:lens(s)
    section('Pip • bridge','head')
    profile=[(.239,2.727,-.042),(.258,2.732,-.023),(.269,2.736,0),(.258,2.732,.023),(.239,2.727,.042)]
    tube(profile,.0137,0x8a4527,'leather',n=19,steps=8,wide=Y,flatten=.646)
    pts=path(profile,24)
    axis=V((.647,.762,0)).normalized()
    for s in [-1,1]:
        for i in range(1,23,2):
            a=pts[i]+.0087*X+.0061*Y*s
            b=pts[i].lerp(pts[i+1],.873)+.0087*X+.0061*Y*s
            rod(a,b,.00082,thread,'thread',5,bevel=0)
        stud(V((.261,2.737,.028*s)),axis,.0031)
