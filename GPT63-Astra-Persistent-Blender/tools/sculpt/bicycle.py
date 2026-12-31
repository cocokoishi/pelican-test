import chain
"""The Swift, a lugged pursuit bicycle with a rod-actuated brass bell."""
from studio import *

R=.460
rear=V((-.775,R,0))
front=V((.775,R,0))
crank=V((-.118,.428,0))
seat=V((-.338,1.063,0))
top=V((.528,1.043,0))
bottom=V((.548,.964,0))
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
        hoop(p,.427,.033,0x232426,'tread',n=27,k=168,flat=.928)
        hoop(p,.395,.014,steel,'rim',n=10,k=100,flat=1.6)
        hoop(p,.382,.004,silver,'chrome',n=6,k=96,flat=3.9)
        for s in [-1,1]:
            hoop(p+Z*(s*.0215),.408,.014,0xdfb577,'gum',n=16,k=158,flat=.606)
            hoop(p+Z*(s*.030),.423,.00182,cream,'paint',n=6,k=143)
            hoop(p+Z*(s*.0221),.397,.003,silver,'chrome',n=6,k=100)
            # Offset valve and counterweight.
            if s==1:
                rod(p+Y*.336,p+Y*.388,.0047,gold,'brass',9)
                disc(p+Y*.344,Y,.0056,.0169,coal,'tyre',9)
                disc(p+Y*.379,Y,.008,.0098,silver,'chrome',8)
                for i in range(3):
                    hoop(p+Y*(.359+.0044*i),.00456,.0009,steel,'chrome',axis=Y,k=11,n=4)
        section(name+' • spoke lacing')
        disc(p,Z,.031,.123,silver,'chrome',24)
        disc(p,Z,.021,.168,steel,'chrome',16)
        for s in [-1,1]:
            disc(p+s*.048*Z,Z,.045,.01,gold,'brass',24)
            disc(p+s*.061*Z,Z,.029,.015,silver,'chrome',12)
            hoop(p+s*.052*Z,.042,.0025,silver,'chrome',n=5,k=26)
            for j in range(14):
                angle=(j+.5)*TAU/14
                q=p+Z*.054*s+V((.033*cos(angle),.033*sin(angle),0))
                bead(q,.0036,0x56382b,'chrome',n=6)
        for j in range(28):
            a=TAU*(j+.5)/28;s=1 if j%2 else -1
            b=a+(.53 if j%4<2 else -.53)
            e=p+.036*V((cos(b),sin(b),0))+Z*(.049*s)
            f=p+.384*V((cos(a),sin(a),0))
            rod(e,f,.00165,silver,'spoke',5,bevel=0)
            rod(f,f.lerp(e,.047),.0032,gilt,'nipple',6,bevel=0)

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
    band=crank.lerp(bottom,.542)
    disc(band,d,.0391,.324,cream,'transfer',32,bevel=.013)
    for side in [-1,1]:
        for gap,l,color in [(.166,.006,red),(.173,.007,gilt),(.182,.004,cream),(.198,.011,cream)]:
            disc(band+side*d*gap,d,.0393,l,color,'brass' if color==gilt else 'paint',26,bevel=.006)
    for s in [-1,1]:
        end=rear+s*.072*Z
        disc(end,Z,.042,.015,red,'paint',14)
        tube([end,rear+V((.15,-.01,.079*s)),crank+V((-.18,0,.066*s)),crank+Z*.045*s],
            lambda u:.016+.008*u,paint,n=10,steps=3)
        rod(end,seat+Z*(.034*s),(.012,.0195),paint,'paint',12)
        for hub in [front,rear]:
            if hub==front:section('Swift • fork washers','steer')
            else:section('Swift • rear washers','root')
            disc(hub+Z*s*.086,Z,.023,.022,gold,'brass',6)
            disc(hub+Z*s*.098,Z,.012,.008,silver,'chrome',8)
            hoop(hub+Z*s*.091,.021,.0028,silver,'chrome',k=21,n=6)
            disc(hub+Z*s*.103,Z,.0073,.004,coal,'chrome',6)
        section('Swift • double diamond','root')
    section('Swift • crown and fork','steer')
    direction=(head-bottom).normalized()
    rod(top,head,.025,silver,'chrome',16)
    for i in [.005,.047,.21,.224]:
        disc(bottom+direction*i,direction,.053,.014,gilt if i==.21 else gold,'brass',20)
    for s in [-1,1]:
        end=front+s*.071*Z
        disc(end,Z,.031,.016,red,'paint',14)
        tube([bottom-direction*.018,bottom+V((.024,-.077,.066*s)),(.684,.574,.071*s),
             (.73,.488,.071*s),end],lambda u:.028-.012*u,paint,n=14,steps=4,wide=Z,flatten=1.15)
        rod(bottom+Z*.067*s+V((.024,-.078,0)),bottom+Z*.068*s+V((.035,-.111,0)),.0285,gold,'brass',14)
    disc(bottom+V((.008,-.033,0)),Z,.039,.139,gold,'brass',14)
    section('Swift • leather saddle','root')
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
    section('Swift • cockpit','steer')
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
        tube(bar[1:],.030,honey,'tape',n=19,steps=12)
        # Staggered leather wrapping and fluted brass end plugs.
        pts=path(bar[1:],40)
        for i in range(1,39,2):
            hoop(pts[i],.0301,.00127,brown,'leather',axis=pts[i+1]-pts[i-1],n=5,k=18)
        disc(pts[-1],pts[-1]-pts[-2],.032,.014,gold,'brass',n=16)
        disc(pts[-1]-.008*X,X,.021,.004,0x233448,'leather')
        # A ribbed gum hood over the cast lever bracket.
        z=.309*s
        hood=[
            (.712,1.227,z,.019,.021),(.731,1.24,z,.026,.03),
            (.752,1.239,z,.034,.033),(.772,1.234,z,.041,.032),
            (.794,1.232,z,.041,.029),(.804,1.225,z,.035,.026),
            (.811,1.219,z,.019,.019),(.814,1.218,z,.015,.016)]
        loft('x',hood,0x67402e,'leather',n=26,steps=4,shape=.753)
        for j in range(8):
            a=.093+j*.099
            x,y,q,h,w=spline(hood,a)
            def ridge(t):
                return (x+.0037*cos(t),y+(h+.00072)*abs(cos(t))**.753,
                        z+(-1 if t<0 else 1)*(w+.00072)*abs(sin(t))**.753)
            tube([ridge((i/13-1)*1.503) for i in range(27)],
                 .00121,0x825641,'leather',n=6)
        pivot=V((.8,1.197,z))
        for sign in [-1,1]:
            q=V((0,0,sign))
            tube([(.751,1.224,z+sign*.021),(.774,1.206,z+sign*.023),
                 (.802,1.197,z+sign*.017)],.011,silver,'chrome',n=12,steps=5,wide=Z,flatten=1.36)
            disc(pivot+q*.027,Z,.013,.004,steel,'chrome',n=23)
            disc(pivot+q*.03,Z,.0109,.0035,gold,'brass',n=23)
            disc(pivot+q*.032,Z,.0079,.003,silver,'chrome',n=18)
            disc(pivot+q*.03347,Z,.004,.00082,coal,'chrome',n=6)
        disc(pivot,Z,.0082,.061,gold,'brass',n=16)
        # Two polished fillets bordering the openings in the blade.
        joint='lever'+('L' if s<0 else 'R')
        axis=[pivot,(.822,1.187,z),(.838,1.165,z),(.85,1.131,z),
              (.853,1.104,z),(.847,1.079,z),(.838,1.062,z)]
        def at(u):return V(spline(axis,clamp(u)))
        def width(u):return .0054+.0021*sin(pi*u)**.64
        for sign in [-1,1]:
            tube([at(i/40)+Z*sign*width(i/40) for i in range(41)],
                lambda u:.00504+.0016*(1-smooth(.13,.31,u)),silver,'chrome',
                n=13,wide=Z,flatten=1.37,bone=joint)
        tube(axis[:2]+[at(.271)],.0117,silver,'chrome',n=17,steps=6,wide=Z,flatten=.72,bone=joint)
        for u in [.316,.416,.51,.607,.701,.802,.896,.952]:
            disc(at(u),Z,.00486,.016,silver,'chrome',n=12,bone=joint)
        oval(at(.995),(.0087,.009,.0121),silver,'chrome',.59,n=16,k=8,bone=joint)
        disc(at(.977),Z,.0032,.0217,gold,'brass',n=8,bone=joint)
        route=[(.776,1.219,.298*s),(.742,1.191,.232*s),(.806,1.176,.163*s),(.869,1.107,.117*s),
           (.79,.996,.074*s),(.58,.98,.075*s)]
        if s<0:
            route+=[(.34,1.015,.054*s),(-.277,1.04,.044*s),(-.431,.938,.079*s)]
        else: route+=[(.564,.963,.096),(.591,.979,.105)]
        tube(route,.0048,coal,'tyre',n=6,steps=6,
             bone=lambda p,u,v:('root','steer',smooth(.137,.726,p.x)))
    section('Swift • turned bell','steer')
    bell=V((.638,1.288,.147))
    disc(bell-Y*.027,Y,.015,.059,steel,'chrome')
    hoop((.638,1.244,.147),.026,.0047,gold,'brass',k=27,n=7)
    disc(bell,Y,.051,.016,coal,'paint')
    hoop(bell+Y*.008,.051,.0036,gilt,'brass',axis=Y,k=38,n=6)
    oval(bell+Y*.01,(.052,.034,.052),gold,'bell',n=68,k=37)
    for h in [.019,.024]:
        R=.052*sqrt(1-((h-.01)/.034)**2)
        hoop(bell+Y*h,R,.00078,honey,'brass',axis=Y,k=42,n=5)
    hoop(bell+Y*.043,.0102,.0011,0x925326,'brass',axis=Y,n=6,k=33)
    disc(bell+Y*.044,Y,.0081,.0057,steel,'chrome',n=19)
    disc(bell+Y*.0467,Y,.0064,.002,silver,'chrome',n=21)
    disc(bell+Y*.04764,Y,.0037,.00073,coal,'brass',n=6)
    section('Swift • sprung striker','striker')
    rod(bell-.021*Y,bell-.083*X-.018*Y,.0053,steel,'chrome',7)
    rod(bell-.083*X-.018*Y,bell-.081*X+.012*Y,.0041,silver,'chrome',7)
    bead(bell-.081*X+.012*Y,.0128,0x554231,'brass',n=14)
    rod(bell-.076*X-.015*Y,bell-.129*X-.014*Y,.0052,gilt,'brass',6)
    oval(bell-.129*X-.014*Y,(.016,.0056,.013),coal,'tyre',n=12,k=6)
    section('Swift • parabolic headlight','steer')
    lamp=V((.762,1.035,0))
    for s in [-1,1]:
        arm=lamp+V((-.032,-.006,.069*s))
        tube([(.559,.966,.034*s),(.628,.984,.069*s),(.681,1.009,.077*s),arm],
             .0071,silver,'chrome',steps=5,n=9,wide=Z,flatten=1.42)
        disc(arm,Z,.014,.014,gold,'brass',12)
        disc(arm+s*.009*Z,Z,.0091,.009,silver,'chrome',6)
    loft('x',[(.636,1.035,0,.009,.009),(.646,1.035,0,.026,.026),
        (.673,1.035,0,.046,.046),(.704,1.035,0,.066,.066),(.745,1.035,0,.078,.078),
        (.787,1.035,0,.079,.079),(.812,1.035,0,.077,.077),(.824,1.035,0,.071,.071)],
        lambda p,u,v:tint(0x671b1c,0xb62618,smooth(.0,.733,u)),'paint',n=42,steps=4)
    for x,r,w,metal,c in [(.741,.077,.0027,'brass',gold),(.778,.079,.0017,'paint',cream),
          (.803,.078,.0053,'brass',gold),(.815,.0758,.0063,'brass',gilt),
          (.824,.073,.008,'chrome',silver),(.832,.069,.0036,'tyre',coal)]:
        hoop((x,1.035,0),r,w,c,metal,axis=X,k=52,n=9)
    # The shader simulates the ridged glass and a recessed filament.
    loft('x',[(.822,1.035,0,.071,.071),(.831,1.035,0,.069,.069),
        (.843,1.035,0,.059,.059),(.848,1.035,0,.041,.041),(.852,1.035,0,.024,.024),
        (.853,1.035,0,.006,.006),(.8531,1.035,0,.001,.001)],0xffdda1,
        'headlamp',n=52,steps=4)
    for i in range(6):
        angle=TAU*i/6
        q=V((.824,1.035+.074*cos(angle),.074*sin(angle)))
        disc(q,X,.0039,.019,gold,'brass',9)
    tube([(.574,.947,.049),(.611,.947,.063),(.686,.963,.061),(.733,.987,.048)],.0037,coal,'tyre',n=7,steps=5)
    for wheel,out in [(front,1),(rear,-1)]:
        up=(bottom-front).normalized() if out>0 else (seat-rear).normalized()
        tangent=V((up.y,-up.x,0))*out
        section('Swift • wheel brake '+('front' if out>0 else 'rear'),'steer' if out>0 else 'root')
        # The bridge is above the tread. Only the two pads reach in to the rim.
        pivot=wheel+up*.514+tangent*.041
        disc(pivot,Z,.017,.147,steel,'chrome',16)
        rod(pivot,pivot-.053*tangent,.012,steel,'chrome',9)
        for s in [-1,1]:
            side=Z*s
            pad=wheel+up*.379+tangent*.026+side*.034
            disc(pivot+side*.069,Z,.016,.021,gold,'brass',14)
            disc(pivot+side*.082,Z,.0086,.008,steel,'chrome',6)
            jaw=('front' if out>0 else 'rear')+'Jaw'+('R' if s>0 else 'L')
            cable=pivot+side*.082+up*.047
            tube([cable,pivot+side*.068,pivot+side*.065-up*.025+tangent*.006,
                  pad+up*.041+side*.022,pad+side*.017],
                  lambda t:.0088+.0039*sin(pi*t),silver,'chrome',n=9,steps=4,wide=Z,flatten=1.35,bone=jaw)
            disc(pad+side*.012,Z,.0108,.017,0x493328,'brass',10,bone=jaw)
            disc(pad+side*.021,Z,.008,.01,0x8e8e86,'chrome',6,bone=jaw)
            rod(pad-side*.004-tangent*.029,pad-side*.004+tangent*.028,.008,coal,'tyre',8,bone=jaw)
            disc(cable,Z,.011,.017,gold,'brass',9,bone=jaw)
        bend=pivot+up*.047
        front_jaw='frontJaw' if out>0 else 'rearJaw'
        rod(bend-.082*Z,bend+.082*Z,.0028,steel,'chrome',5,
            bone=lambda p,u,v:(front_jaw+'L',front_jaw+'R',u))
        q=bend+Z*(.082*out)
        if out==1:
            controls=[(.591,.979,.105),(.617,1.006,.095),q]
        else:
            controls=[(-.431,.938,-.079),(-.485,.95,-.071),q]
        tube(controls,.004,coal,'tyre',n=6,steps=4)

def drive():
    section('Swift • bottom bracket','root')
    disc(crank,Z,.055,.143,red,'paint',20)
    disc(crank,Z,.043,.178,silver,'chrome',20)
    big=chain.R;small=chain.r
    for p,r,bone,count in [(crank,big,'crank',chain.teeth),(rear,small,'cog',chain.rear_teeth)]:
        section('Swift • '+bone,bone)
        a=p+Z*.098
        hoop(a,r-.013,.0082,gold,'brass',n=10,k=87 if r==big else 42,flat=.68)
        hoop(a,r-.025,.004,silver,'chrome',n=6,k=60 if r==big else 24)
        for j in range(count):
            t=TAU*j/count+(chain.front_clock if r==big else chain.rear_clock)
            d=V((cos(t),sin(t),0))
            rod(a+d*(r-.008),a+d*(r+.007),(.0068,.0033),silver,'chrome',7,bevel=0)
        if r==big:
            for j in range(5):
                t=TAU*j/5+bind_angle
                d=V((cos(t),sin(t),0))
                rod(a,a+d*(r-.021),(.023,.014),steel,'chrome',8,bevel=.05)
                disc(a+d*(r-.028),Z,.009,.039,gilt,'brass',8)
                disc(a+d*(r-.028)+Z*.021,Z,.004,.004,coal,'chrome',6)
        else:
            disc(a,Z,.0306,.015,steel,'chrome',27)
            disc(a+Z*.009,Z,.023,.0095,0xa59b82,'chrome',12)
            disc(a+Z*.016,Z,.014,.007,gold,'brass',6)
            disc(a+Z*.021,Z,.0067,.0063,coal,'tyre',6)
            hoop(a+Z*.012,.022,.0022,coal,'chrome',k=24,n=5)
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
    chain.make()

def make():
    wheels()
    chassis()
    cockpit()
    drive()
    import speedometer
    speedometer.make()
