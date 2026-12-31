"""The Swift, a lugged pursuit bicycle with a rod-actuated brass bell."""
from studio import *

R=.460
rear=V((-.775,R,0))
front=V((.775,R,0))
crank=V((-.118,.428,0))
seat=V((-.338,1.063,0))
top=V((.528,1.043,0))
bottom=V((.586,.862,0))
head=V((.485,1.177,0))
saddle=V((-.377,1.178,0))
HUB=(.645,1.243)
HANDS=(.694,1.236,.297)
paint=0xe62c22
bright=0xfc4928
red=0x992425
cream=0xffedc4
gold=0xe4a557
gilt=0xffdc8c
silver=0xb7d1df
steel=0x435667
coal=0x162535
brown=0x863c29
honey=0xc6642d
bind_angle=-.24
arm=.195

def pedal(s,angle=bind_angle):
    return crank+V((s*arm*cos(angle),s*arm*sin(angle),s*.157))
def wheels():
    for name,p in [('Front',front),('Rear',rear)]:
        section(name+' • beaded tyre',name.lower())
        hoop(p,.427,.033,0x152030,'tyre',n=16,k=112,flat=.92)
        hoop(p,.395,.014,steel,'rim',n=10,k=100,flat=1.6)
        hoop(p,.382,.004,silver,'chrome',n=6,k=96,flat=3.9)
        for s in [-1,1]:
            hoop(p+Z*(s*.0215),.408,.014,0xf7d495,'tyre',n=9,k=104,flat=.60)
            hoop(p+Z*(s*.030),.423,.0024,cream,'paint',n=5,k=104)
            hoop(p+Z*(s*.0221),.397,.003,silver,'chrome',n=6,k=100)
            # Offset valve and counterweight.
            if s==1:rod(p+Y*.35,p+Y*.388,.0047,gold,'brass',8)
        section(name+' • spoke lacing')
        disc(p,Z,.031,.123,silver,'chrome',24)
        disc(p,Z,.021,.168,steel,'chrome',16)
        for s in [-1,1]:
            disc(p+s*.048*Z,Z,.045,.01,gold,'brass',24)
            disc(p+s*.061*Z,Z,.029,.015,silver,'chrome',12)
        for j in range(28):
            a=TAU*(j+.5)/28;s=1 if j%2 else -1
            b=a+(.53 if j%4<2 else -.53)
            e=p+.036*V((cos(b),sin(b),0))+Z*(.049*s)
            f=p+.384*V((cos(a),sin(a),0))
            rod(e,f,.00165,silver,'chrome',5,bevel=0)
            rod(f,f.lerp(e,.047),.0032,gilt,'brass',6,bevel=0)

def lug(a,b,r=.032,mid=paint,trim=True):
    d=(b-a).normalized()
    rod(a,b,r,mid,'paint',18)
    if trim:
        for p,s in [(a,1),(b,-1)]:
            h=d*s
            rod(p,p+h*r*2.1,r*1.13,red,'paint',16)
            rod(p+h*r*1.67,p+h*r*2.18,r*1.16,gold,'brass',18)
            rod(p+h*r*2.75,p+h*r*2.95,r*1.034,cream,'paint',16,bevel=.025)

def chassis():
    section('Swift • double diamond','root')
    shaft=(seat-crank).normalized()
    lug(crank,seat,.035)
    rod(seat,seat+shaft*.111,.025,silver,'chrome',14)
    rod(seat,seat+shaft*.019,.044,gold,'brass',16)
    lug(seat,top,.028)
    lug(crank,bottom,.038,bright)
    lug(bottom-.034*(head-bottom).normalized(),top+.036*(head-bottom).normalized(),.044)
    for a,b,r in [(seat,top,.028),(crank,bottom,.038),(crank,seat,.035)]:
        for s in [-1,1]:
            n=(b-a).cross(Z).normalized()
            rod(a.lerp(b,.12)+n*.011+Z*s*(r-.003),a.lerp(b,.88)+n*.011+Z*s*(r-.003),
                .00155,gilt,'brass',5,bevel=0)
    d=(bottom-crank).normalized()
    band=crank.lerp(bottom,.53)
    for gap,l,color in [(0,.26,cream),(.152,.009,cream),(-.152,.009,cream)]:
        disc(band+d*gap,d,.0389,l,color,'paint',20,bevel=.012)
    # Recessed brass dart on either side of the down tube.
    for s in [-1,1]:
        u=V((-d.y,d.x,0))
        a=band+s*.039*Z
        for j in range(-1,2):
            c=a+j*.054*d
            for sign in [-1,1]:
                rod(c-.022*d+u*.018*sign-Z*(s*.003),c+.013*d,.005,paint,'paint',6)
    for s in [-1,1]:
        end=rear+s*.072*Z
        disc(end,Z,.042,.015,red,'paint',14)
        tube([end,rear+V((.15,-.01,.079*s)),crank+V((-.18,0,.066*s)),crank+Z*.045*s],
            lambda u:.016+.008*u,paint,n=10,steps=3)
        rod(end,seat+Z*(.026*s),(.012,.0195),paint,'paint',12)
        for hub in [front,rear]:
            disc(hub+Z*s*.086,Z,.023,.022,gold,'brass',6)
            disc(hub+Z*s*.098,Z,.012,.008,silver,'chrome',8)
    section('Swift • crown and fork')
    direction=(head-bottom).normalized()
    rod(top,head,.025,silver,'chrome',16)
    for i in [.005,.047,.21,.224]:
        disc(bottom+direction*i,direction,.053,.014,gilt if i==.21 else gold,'brass',20)
    for s in [-1,1]:
        end=front+s*.071*Z
        disc(end,Z,.031,.016,red,'paint',14)
        tube([bottom-direction*.018,bottom+V((.024,-.077,.066*s)),(.68,.569,.071*s),
             (.73,.488,.071*s),end],lambda u:.028-.012*u,paint,n=14,steps=4,wide=Z,flatten=1.15)
        rod(bottom+Z*.067*s+V((.024,-.078,0)),bottom+Z*.068*s+V((.035,-.111,0)),.0285,gold,'brass',14)
    disc(bottom+V((.008,-.033,0)),Z,.039,.139,gold,'brass',14)
    section('Swift • leather saddle')
    disc(saddle-Y*.048,Z,.033,.12,steel,'chrome')
    for s in [-1,1]:
        tube([saddle+V((-.115,.026,.091*s)),saddle+V((-.055,-.04,.046*s)),
             saddle+V((.031,-.053,.031*s)),saddle+V((.175,.005,.026*s))],
             .007,silver,'chrome',n=7,steps=4)
    loft('x',[(-.562,1.218,0,.006,.023),(-.53,1.203,0,.028,.113),(-.43,1.188,0,.034,.147),
        (-.323,1.185,0,.031,.087),(-.20,1.192,0,.026,.043),(-.169,1.19,0,.012,.018)],brown,'leather',n=20,shape=.73)
    for s in [-1,1]:
        for i in range(3):
            bead((-.515+i*.033,1.20,s*(.129+.015*sin(i*.91))),.009,gold,'brass',n=7)

def cockpit():
    section('Swift • cockpit','root')
    center=V((*HUB,0))
    rod(head,center,.026,silver,'chrome',16)
    disc(head,Y,.036,.043,gold,'brass',12)
    disc(head+Y*.024,Y,.021,.017,steel,'chrome',6)
    disc(center,Z,.039,.046,gold,'brass',18)
    disc(center,Z,.021,.47,silver,'chrome',16)
    for s in [-1,1]:
        bar=[center+Z*.19*s,(.656,1.243,.261*s),(.706,1.224,.298*s),
             (.764,1.193,.307*s),(.786,1.127,.308*s),(.748,1.065,.31*s),(.59,1.042,.316*s)]
        tube(bar,.021,silver,'chrome',n=12,steps=6)
        tube(bar[1:],.030,honey,'leather',n=12,steps=6)
        # Staggered leather wrapping and fluted brass end plugs.
        pts=path(bar[1:],40)
        for i in range(1,39,2):
            hoop(pts[i],.0299,.00185,brown,'leather',axis=pts[i+1]-pts[i-1],n=4,k=12)
        disc(pts[-1],pts[-1]-pts[-2],.032,.014,gold,'brass',n=16)
        disc(pts[-1]-.008*X,X,.021,.004,0x233448,'leather')
        # Hood and brake lever.
        oval((.777,1.218,.308*s),(.038,.066,.031),coal,'leather',-.5,n=14,k=8)
        tube([(.794,1.217,.309*s),(.837,1.176,.309*s),(.855,1.095,.309*s),
             (.838,1.064,.309*s)],.0095,silver,'chrome',n=7,steps=4,wide=Z,flatten=.78)
        disc((.80,1.197,.309*s),Z,.012,.061,gold,'brass',n=10)
        route=[(.775,1.224,.289*s),(.86,1.26,.198*s),(.91,1.15,.129*s),
           (.79,.996,.074*s),(.58,.98,.075*s)]
        if s<0:
            route+=[(.34,1.015,.054*s),(-.277,1.04,.044*s),(-.56,.795,.065*s)]
        else: route+=[(.563,.886,.073),(.609,.844,.067)]
        tube(route,.0048,coal,'tyre',n=6,steps=6)
    section('Swift • bell and headlight')
    bell=V((.638,1.288,.147))
    disc(bell-Y*.02,Y,.016,.049,steel,'chrome')
    disc(bell,Y,.051,.016,coal,'paint')
    oval(bell+Y*.01,(.052,.034,.052),gold,'brass',n=18,k=9)
    bead(bell+Y*.042,.009,steel,'chrome')
    rod(bell+.014*Y,bell-.08*X,.007,steel,'chrome',7)
    bead(bell-.08*X,.014,coal,'tyre')
    lamp=V((.762,.998,0))
    rod((.58,.857,0),lamp,.012,silver,'chrome')
    oval(lamp,(.112,.079,.079),red,'paint',n=24,k=12)
    disc(lamp+.057*X,X,.075,.026,gold,'brass',24)
    oval(lamp+.069*X,(.031,.066,.066),0xffe7a6,'light',n=24,k=12)
    hoop(lamp+.071*X,.066,.006,gilt,'brass',axis=X,k=26)
    for p in (V((.605,.829,0)),V((-.546,.776,0))):
        disc(p,Z,.022,.172,steel,'chrome',12)
        for s in [-1,1]:
            disc(p+Z*s*.079,Z,.019,.023,gold,'brass',10)
            rod(p+Z*s*.079,p+V((-.021,.012,.049*s)),.013,steel,'chrome',9)

def drive():
    section('Swift • bottom bracket','root')
    disc(crank,Z,.055,.143,red,'paint',20)
    disc(crank,Z,.043,.178,silver,'chrome',20)
    big=.141;small=.054
    for p,r,bone,count in [(crank,big,'crank',46),(rear,small,'cog',18)]:
        section('Swift • '+bone,bone)
        a=p+Z*.098
        hoop(a,r-.012,.012,gold,'brass',n=8,k=64 if r==big else 32,flat=.56)
        hoop(a,r-.025,.004,silver,'chrome',n=6,k=60 if r==big else 24)
        for j in range(count):
            t=TAU*j/count
            d=V((cos(t),sin(t),0))
            rod(a+d*(r-.008),a+d*(r+.007),(.009,.005),silver,'chrome',5,bevel=0)
        if r==big:
            for j in range(5):
                t=TAU*j/5+bind_angle
                d=V((cos(t),sin(t),0))
                rod(a,a+d*(r-.021),(.023,.014),steel,'chrome',8,bevel=.05)
                disc(a+d*(r-.028),Z,.009,.039,gilt,'brass',8)
                disc(a+d*(r-.028)+Z*.021,Z,.004,.004,coal,'chrome',6)
        else:
            disc(a,Z,.033,.015,silver,'chrome')
    for s,side in [(1,'R'),(-1,'L')]:
        section('Swift • crank '+side,'crank')
        start=crank+Z*.119*s
        end=pedal(s)-Z*.038*s
        rod(start,end,(.024,.018),silver,'chrome',10)
        disc(start,Z,.035,.026,steel,'chrome',16)
        disc(start+Z*.016*s,Z,.022,.015,gold,'brass',8)
        disc(start+Z*.024*s,Z,.013,.005,silver,'chrome',6)
        section('Swift • pedal '+side,'pedal'+side)
        p=pedal(s)
        disc(p,Z,.018,.153,silver,'chrome',12)
        for j in [-1,1]:
            disc(p+j*.051*X,Z,.014,.12,steel,'tyre',10)
            rod(p+j*.054*Z-.056*X,p+j*.054*Z+.056*X,.013,gold,'brass',8)
            rod(p+j*.067*Z-.034*X,p+j*.067*Z+.034*X,.007,0xff8b22,'light',6)
    section('Swift • roller chain','root')
    # Tangent points on the pitch circles. The highlights travel in the shader.
    d=crank-rear
    angle=atan2(d.y,d.x)
    a=acos((small-big)/d.length)
    pts=[]
    for center,r,t1,t2,count in [(rear,small,a,TAU-a,18),(crank,big,-a,a,36)]:
        for i in range(count):
            t=angle+mix(t1,t2,i/(count-1))
            pts.append(center+V((r*cos(t),r*sin(t),.098)))
    for s in [.0065,-.0065]:
        tube([v+Z*s for v in pts],.0056,steel,'chrome',n=7,wide=Z,loop=True,flatten=1.84)
    # Individual rollers.
    spans=[(a-b).length for a,b in zip(pts,pts[1:]+pts[:1])]
    c=0
    for i in range(int(sum(spans)/.019)):
        t=i*.019
        while c+1<len(spans) and sum(spans[:c+1])<t: c+=1
        p=pts[c].lerp(pts[(c+1)%len(pts)],(t-sum(spans[:c]))/spans[c])
        disc(p,Z,.0048,.029,gold,'brass',6,bevel=0)

def make():
    wheels()
    chassis()
    cockpit()
    drive()
