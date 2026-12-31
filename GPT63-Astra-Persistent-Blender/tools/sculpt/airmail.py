"""Cirrus Model 63 twin float mail plane. Model units are 3.1 metres.
Complete biplane, fluted radial, floats, flying wires and pilot.
"""
from studio import *

PAINT=0xc12b1c
CREAM=0xffe6b4
GOLD=0xe4a245
BLACK=0x17181d
METAL=0x98948c
INK=0x182838
LEATHER=0x592f1e
YELLOW=0xffc644
BODY=[
  (-1.552,.055,.001,.007),(-1.499,.055,.027,.018),
  (-1.286,.046,.078,.047),(-1.06,.04,.101,.069),
  (-.724,.032,.133,.104),(-.416,.02,.167,.136),
  (-.228,.016,.18,.154),(-.078,.008,.187,.164),
  (.118,.007,.194,.175),(.308,.006,.207,.184),
  (.477,.001,.211,.192),(.596,.004,.191,.178),
  (.681,0,.171,.156),(.708,0,.16,.143)
]
TUBS=[(-.26,.149,.091),(.11,.139,.106)]
def station(x):
    j=0
    while j<len(BODY)-2 and x>BODY[j+1][0]:
        j+=1
    t=clamp((x-BODY[j][0])/(BODY[j+1][0]-BODY[j][0]))
    _,y,ry,rz=spline(BODY,(j+t)/(len(BODY)-1))
    return y,ry,rz

def lip(x,z):
    y,ry,rz=station(x)
    return y+ry*sqrt(max(0.,1.-(z/rz)**2))
def hull():
    section('01 • doped linen fuselage','root')
    rings=[]
    for i in range(163):
        x,cy,ry,rz=spline(BODY,i/162)
        ring=[]
        for j in range(80):
            a=j*TAU/80
            z=sin(a)*rz
            y=cy+cos(a)*ry
            well=0
            for q,w,h in TUBS:
                dist=((x-q)/w)**2+(z/h)**2
                well=max(well,smooth(1.151,.691,dist)*smooth(.053,.092,y))
            y-=well*.104
            ring.append((V((x,y,z)),well,j/80))
        rings.append(ring)
    sweep(rings,lambda p,u,v:tint(PAINT,0x1a1714,smooth(.009,.287,u)),'fuselage')
    for x in [.431,.518,.592]:
        y,ry,rz=station(x)
        pts=[V((x,y+cos(TAU*j/44)*ry,sin(TAU*j/44)*rz)) for j in range(44)]
        tube(pts,.00234,METAL,'steel',n=6,loop=True)
        for j in range(26):
            a=(j+.5)*TAU/26
            bead((x,y+cos(a)*ry,sin(a)*rz),.00387,METAL,'steel',n=6)
    for side in [-1,1]:
        for j in range(7):
            x=.315+.016*j
            y,h,w=station(x)
            oval((x,y+.005,side*w),(.005,.039,.0043),INK,'steel',n=9,k=6,tilt=.21)
            tube([(x+.006,y-.027,side*(w-.002)),(x+.002,y+.005,side*(w+.007)),
              (x-.003,y+.041,side*(w-.002))],.0037,CREAM,'trim',n=6,steps=3)
        for j in range(3):
            x=-1.41+j*.049
            _,_,w=station(x)
            bead((x,.047,side*(w-.001)),.00497,GOLD,'brass',n=7)
    section('02 • cockpit coaming','root')
    for k,(x,w,h) in enumerate(TUBS):
        pts=[]
        for i in range(64):
            a=i*TAU/64
            xx=x+w*cos(a)
            z=h*sin(a)
            pts.append(V((xx,lip(xx,z)+.004,z)))
        tube(pts,.0118,LEATHER,'leather',loop=True,n=9)
        tube([p+.008*Y for p in pts],.00287,0xcf864a,'leather',loop=True,n=6)
        oval((x-.076,.155,0),(.038,.058,.078),LEATHER,'leather',tilt=.182,n=20,k=9)
        disc((x+.088,.151,0),X,.062,.015,BLACK,'black',18)
        for i in range(4):
            y=.151+.026*(.5-(i//2));z=.031*(i%2-.5)
            disc((x+.078,y,z),X,.0119,.007,GOLD,'brass',11)
            disc((x+.073,y,z),X,.0097,.005,INK,'glass',11)
        # A single rounded windscreen wrapped in a polished channel.
        htop=.115 if k==0 else .098
        A=[]
        for i in range(22):
            a=mix(-1,1,i/21)
            xx=x+.088+.058*(1-a*a)
            z=h*a
            low=lip(xx,z)
            A.append([V((xx-.052*t,low+htop*(.271+.729*sqrt(max(0,1-a*a)))*t,z*(1-.121*t))) for t in (0,.36,.72,1)])
        pts=[(q,i/21,j/3) for i,row in enumerate(A) for j,q in enumerate(row)]
        polys=[]
        for i in range(21):
            for j in range(3):
                h0=4*i+j;polys.append((h0,h0+1,h0+5,h0+4))
        add(pts,polys,0x73939e,'glass')
        tube([a[-1] for a in A],.0036,GOLD,'brass',n=6)
        tube(A[0],.0046,METAL,'steel',n=6)
        tube(A[-1],.0046,METAL,'steel',n=6)
    # Dark leather helmet, round flight goggles, a brass clasp and
    # an ivory scarf tucked down inside the rear cockpit.
    section('03 • pilot','root')
    neck=V((-.296,.21,0))
    oval(neck,(.061,.071,.067),0x4a3121,'leather',n=17,k=10)
    for j in range(3):
        hoop(neck+(.003*j)*Y,.052,.0098,CREAM,'linen',axis=Y,k=24,n=6)
    skull=neck+V((-.011,.077,0))
    oval(skull,(.066,.076,.061),LEATHER,'leather')
    oval(skull+.048*X-.022*Y,(.026,.046,.042),0x995a3b,'linen',n=16,k=10)
    oval(skull+.074*X-.014*Y,(.012,.016,.011),0xc97d51,'linen',n=10,k=8)
    hoop(skull,.059,.0076,BLACK,'leather',axis=Y,k=24,n=7)
    for s in [-1,1]:
        p=skull+V((.065,.003,s*.021))
        disc(p,X,.022,.013,GOLD,'brass',19)
        oval(p+.007*X,(.009,.017,.018),0x172731,'glass',n=13,k=7)
        disc(skull-.016*Y+s*.059*Z,Z,.031,.014,LEATHER,'leather',14)
        disc(skull-.016*Y+s*.067*Z,Z,.021,.011,BLACK,'black',13)

def chord(u,upper):
    """Stagger, swept leading edge and a rounded last rib."""
    span=1.863 if upper else 1.592
    c=.553 if upper else .481
    tip=1-sqrt(max(.00003,1-clamp((u-.851)/.149)**2))
    chord=c*(1-.045*u-.932*tip)
    x=(.609 if upper else .311)-.082*u-.189*tip
    root_cut=.059*smooth(.138,0,u) if upper else 0
    height=(.384 if upper else -.151)+(.033 if upper else .054)*span*u
    return x,height,span*u,chord-root_cut

def panel(side,upper,name,start,end,lo,hi,n):
    # Cross-sections incorporate camber, a rounded nose and shallow
    # scallops in the taut fabric between ribs. UV retains physical chord.
    moving=name.startswith('flap')
    letter='U' if upper else 'L'
    joint=('aileron'+letter+str(side)) if moving else 'root'
    section('04 • '+name+letter+str(side),joint)
    rows=[]
    for i in range(n+1):
        # Double up the ribs at either end. Keep loft caps from
        # turning the smooth fabric normal inward across a whole bay.
        t=i/n
        u=mix(start,end,(.5-.5*cos(pi*t)) if name=='tip' else .67*t+.33*(.5-.5*cos(pi*t)))
        x,y,z,c=chord(u,upper)
        row=[]
        for j in range(48):
            a=TAU*j/48
            t=mix(lo,hi,(1-cos(a))*.5)
            ry=.135*(.2969*sqrt(t)-.126*t-.3516*t*t+.2843*t**3-.1015*t**4)*5
            full=ry*(1 if j<24 else -1)
            if moving:
                full*=.327+.672*smooth(.748,.762,t)
            lift=c*(.026*sin(t*pi)+full)+.017*(.34-t)
            ripple=.0017*sin(pi*u*19)**2*sin(pi*t)**2
            row.append((V((x-t*c,y+lift-ripple,side*z)),u,t))
        rows.append(row)
    def inset(row,towards):
        return [(p.lerp(q,.017),u,v) for (p,u,v),(q,_,_) in zip(row,towards)]
    rows.insert(1,inset(rows[0],rows[1]))
    rows.insert(-1,inset(rows[-1],rows[-2]))
    sweep(rows,lambda p,u,v:tint(PAINT,CREAM,smooth(.79,.85,u)),'wing')

def wings():
    for side in [-1,1]:
        for upper in [False,True]:
            root=0 if upper else .039
            panel(side,upper,'wing',root,.52,0,1,26)
            panel(side,upper,'outer',.52,.925,0,.744,25)
            panel(side,upper,'flap',.521,.924,.748,1,26)
            panel(side,upper,'tip',.925,1,0,1,11)
            section('05 • hinge fittings','root')
            for u in [.528,.616,.711,.804,.902]:
                x,y,z,c=chord(u,upper)
                disc((x-.746*c,y-.007,side*z),Z,.006,.036,METAL,'steel',9)
            x,y,z,c=chord(.955,upper)
            if not upper:continue
            bead((x-c*.45,y+.039,side*z),.0173,0xff3925 if side<0 else 0x4dffc1,'bulb',n=11)
            # A slight step for the folding navigation lamps.
            rod((x-c*.45,y,side*z),(x-c*.45,y+.036,side*z),.0116,BLACK,'steel',10)

        section('06 • laminated struts and flying wires','root')
        left=lambda x,y,z:V((x,y,z*side))
        A=left(.211,-.102,.997)
        B=left(-.082,-.094,.997)
        C=left(.438,.419,1.258)
        D=left(.145,.429,1.258)
        wires=[(A,C),(B,C),(B,D)]
        for a,b in wires:
            rod(a,b,.0121,INK,'enamel',12)
            for p,q in [(a,b),(b,a)]:
                rod(p,p.lerp(q,.094),.0156,PAINT,'enamel',10)
                rod(p,p.lerp(q,.047),.0164,GOLD,'brass',10)
        for a,b in [(left(.273,-.093,.133),C),(left(-.041,-.121,.097),D),
                    (left(.474,.397,.229),A),(left(.145,.394,.228),B)]:
            for delta in [-.004,.004]:
                d=delta*X
                rod(a+d,b+d,.0012,0x564e4a,'steel',5)
            rod(a,a.lerp(b,.048),.0031,METAL,'steel',8)
        for a,b in [(left(.416,.101,.139),left(.464,.405,.227)),
                    (left(.271,.119,.121),left(.139,.4,.213)),
                    (left(.444,.102,.133),left(.139,.4,.213))]:
            rod(a,b,.0094,INK,'steel',10)
        rod(left(.038,-.046,1.292),left(.16,.411,1.454),.00387,0x735441,'steel',8)

    section('07 • tailplane','root')
    for side in [-1,1]:
        def sheet(rudder):
            base=[(.003,-1.061,.381),(.162,-1.111,.361),(.314,-1.177,.301),
                (.423,-1.244,.219),(.501,-1.324,.118),(.518,-1.396,.006)]
            if rudder:
                base=[(.005,-1.159,.417),(.136,-1.227,.369),(.269,-1.294,.286),
                    (.34,-1.363,.184),(.379,-1.41,.101),(.386,-1.443,.006)]
            for move in [False,True]:
                bone=('rudder' if rudder else 'elevator') if move else 'root'
                rows=[]
                for k in range(27):
                    u=k/26
                    a,x,c=spline(base,u)
                    row=[]
                    for j in range(22):
                        t=j*TAU/22
                        ratio=.5-.5*cos(t)
                        xx=mix(-1.448-c*.39,-1.423,ratio) if move else mix(-1.419,x,ratio)
                        d=.0151*(1-.673*u**3)*sin(t)
                        p=V((xx,.054+(a if rudder else d),d if rudder else a*side))
                        row.append((p,u,ratio))
                    rows.append(row)
                sweep(rows,CREAM if move else PAINT,'tailplane',bone)
        sheet(False)
        if side==1:sheet(True)
        for p in [(-1.332,.307,0),(-1.33,-.015,0)]:
            rod(p,(-1.36,.054,.378*side),.00258,METAL,'steel',7)
        for j in range(3):
            disc((-1.421,.052,(.146+j*.154)*side),Z,.0074,.019,METAL,'steel',8)
    for j in range(3):
        disc((-1.42,.106+.131*j,0),Y,.0074,.021,GOLD,'brass',8)

def engine():
    section('08 • radial engine','root')
    # Exhaust collector, open annular cowling and a rolled lip.
    hoop((.686,0,0),.178,.0142,0x674434,'steel',axis=X,k=52,n=9)
    disc((.75,0,0),X,.145,.123,INK,'black',32)
    cylinder=[
        (.689,.217),(.693,.231),(.719,.241),(.835,.248),
        (.926,.246),(.965,.229),(.974,.212),(.969,.199),
        (.956,.193),(.936,.196),(.894,.219),(.728,.214),
        (.711,.213),(.692,.207)
    ]
    rings=[]
    for i,(x,h) in enumerate(cylinder):
        rings.append([(V((x,h*cos(TAU*j/64),h*sin(TAU*j/64))),i/len(cylinder),j/64) for j in range(64)])
    def paint(p,u,v):
        if u>.69:return 0x301d14
        if .32<u<.62:return CREAM
        return PAINT
    sweep(rings,paint,'enamel',loop=True)
    for x,r,h,color,mat in [(.704,.237,.0034,GOLD,'brass'),(.918,.246,.0035,CREAM,'trim'),
                            (.73,.242,.0022,METAL,'steel'),(.971,.216,.0047,GOLD,'brass')]:
        hoop((x,0,0),r,h,color,mat,axis=X,k=62,n=7)
    for j in range(36):
        t=TAU*j/36
        bead((.746,.2434*cos(t),.2434*sin(t)),.0033,METAL,'steel',n=5)
    for side in [-1,1]:
        a=V((.698,-.081,.153*side))
        b=V((.557,-.21,.123*side))
        tube([a,(.633,-.136,.145*side),b],.0204,0x745039,'steel',n=14,steps=3)
        disc(b,b-a,.016,.0017,BLACK,'black',14)
        disc((.618,-.148,.138*side),b-a,.0224,.011,METAL,'steel',14)
    block=V((.854,0,0))
    for j in range(9):
        t=j*TAU/9
        d=Y*cos(t)+Z*sin(t)
        c=X.cross(d)
        def at(x,y,z=0):
            return block+d*y+X*x+c*z
        rod(at(0,.061),at(0,.199),.0352,0x322c23,'steel',n=12)
        for k in range(9):
            h=.096+k*.0096
            disc(at(0,h),d,.0391+(k//6)*.003,.0047,0x766d66,'steel',11,bevel=0)
        disc(at(0,.184),d,.044,.026,0x978578,'steel',14)
        for side in [-1,1]:
            rod(at(.062,.053,side*.012),at(.039,.173,side*.029),.00321,METAL,'steel',n=7)
            oval(at(.024,.194,side*.025),(.029,.013,.016),0x71665b,'steel',n=10,k=5)
            tube([at(-.021,.176,.019*side),at(-.047,.168,.036*side),at(-.167,.172,.034*side)],
                 .0094,0x463126,'steel',n=7,steps=2)
    disc((.866,0,0),X,.083,.162,0x565258,'steel',29)
    disc((.929,0,0),X,.089,.024,0x9e958a,'steel',32)
    oval((.934,0,0),(.072,.068,.068),0x425160,'steel',n=26,k=13)
    for j in range(14):
        t=j*TAU/14
        disc((.943,.076*cos(t),.076*sin(t)),X,.0041,.01,METAL,'steel',6)
    rod((.965,0,0),(1.101,0,0),.0254,0x55514a,'steel',22)
    section('09 • laminated propeller','propeller')
    disc((1.052,0,0),X,.053,.039,GOLD,'brass',32)
    for j in range(8):
        t=j*TAU/8
        disc((1.074,.044*cos(t),.044*sin(t)),X,.0049,.01,0x635d54,'steel',6)
    oval((1.083,0,0),(.058,.042,.042),METAL,'steel',n=32,k=18)
    for side in [-1,1]:
        rings=[]
        for i in range(47):
            u=i/46
            h=.029+.392*u
            a=.611*exp(-u*2.28)+.085
            chord=(.019+.018*sin(pi*u)**.84)*(.052+.948*sqrt(max(.0001,1.-u**13)))
            width=.0084*(1.-u*.893)
            ring=[]
            for j in range(19):
                s=j*TAU/19
                z=cos(s)*chord
                x=sin(s)*width
                p=V((1.046+z*sin(a)+x*cos(a),side*h,side*(z*cos(a)-x*sin(a)+.018*u*u)))
                ring.append((p,u,j/19))
            rings.append(ring)
        def wood(p,u,v):
            if .808<u<.863 or u>.919:return YELLOW
            return tint(0x47180c,0x834124,.32+.29*cos(v*12*pi))
        sweep(rings,wood,'wood')

def floats():
    sides=[
        (-1.148,.023,.031,.027),
        (-1.127,.021,.039,.038),
        (-.902,.018,.064,.047),
        (-.539,.015,.087,.062),
        (-.063,.008,.1,.071),
        (.054,.008,.105,.074),
        (.059,-.006,.105,.09),
        (.063,-.006,.105,.09),
        (.146,-.005,.105,.09),
        (.279,-.004,.101,.086),
        (.572,.002,.095,.083),
        (.839,.043,.083,.067),
        (1.002,.091,.063,.054),
        (1.103,.124,.043,.036),
        (1.158,.144,.013,.014),
        (1.162,.147,.002,.002),
    ]
    # The step breaks the wetted surface in two. Keep its three frames
    # linear so the concave corners survive mesh simplification.
    vsection=[(0,1),(.62,.97),(.93,.7),(1,.32),(1,-.317),(.981,-.421),
             (.781,-.49),(.123,-.934),(0,-1)]
    vsection+= [(-a,b) for a,b in reversed(vsection[1:-1])]
    for side in [-1,1]:
        z0=side*.453
        y0=-.673
        section('10 • planing floats','root')
        sections=[]
        for i in range(len(sides)-1):
            n=1 if i in (4,5,6,7) else 5
            for j in range(n):
                a=j/n
                row=tuple(mix(p,q,a) for p,q in zip(sides[i],sides[i+1])) if i in (3,8) else spline(sides,(i+a)/(len(sides)-1))
                sections.append(row)
        sections.append(sides[-1])
        rings=[]
        for i,(x,y,w,h) in enumerate(sections):
            ring=[]
            for j,(c,d) in enumerate(vsection):
                p=V((x,y0+y+h*d,z0+w*c))
                ring.append((p,i/(len(sections)-1),.5+.5*d))
            rings.append(ring)
        def body(p,u,v):
            if v<.34:return INK
            if v<.54:return PAINT
            return 0xe4ddd0
        sweep(rings,body,'pontoon')
        for j in [4,12]:
            tube([a[j][0] for a in rings],.00373,METAL,'steel',n=6)
        for j in [3,13]:
            tube([a[j][0] for a in rings],.00242,GOLD,'brass',n=6)
        tube([a[8][0] for a in rings],.0029,0x504540,'steel',n=6)
        for x,y,w,h in [sections[i] for i in (4,11,16,22,28,32,37,42)]:
            pts=[V((x,y0+y+d*h*1.013,z0+c*w*1.007)) for c,d in vsection]
            tube(pts,.0014,0x867567,'steel',loop=True,n=5)
        for x,y,w,h in [sections[i] for i in (7,14,25,35)]:
            disc((x,y0+y+h-.002,z0),Y,.0291,.0093,METAL,'steel',15)
            disc((x,y0+y+h+.004,z0),Y,.0213,.006,0x6b5651,'steel',15)
        rod((-1.154,y0+.113,z0),(-1.154,y0-.093,z0),.0059,INK,'steel',9)
        loft('y',[(y0-.14,-1.188,z0,.004,.002),(y0-.125,-1.19,z0,.051,.005),
            (y0-.072,-1.198,z0,.059,.006),(y0+.032,-1.191,z0,.044,.005),
            (y0+.041,-1.18,z0,.021,.004)],PAINT,'enamel',n=12,bone='waterRudder')
        rod((-1.153,y0+.093,z0),(-.363,-.094,.054*side),.0017,INK,'steel',6)
        section('11 • float rigging','root')
        A,B=V((.512,y0+.068,z0)),V((-.302,y0+.071,z0))
        C,D=V((.416,-.119,.127*side)),V((-.287,-.119,.103*side))
        for p,q in [(A,C),(B,D),(B,C),(B,V((.133,-.103,1.01*side)))]:
            rod(p,q,.01467,INK,'enamel',n=10)
            for a,b in [(p,q),(q,p)]:
                rod(a,a.lerp(b,.122),.0163,PAINT,'enamel',n=9)
                rod(a,a.lerp(b,.046),.0179,METAL,'steel',n=9)
        for p,q in [(A,V((.412,-.123,-.117*side))),(B,V((-.28,-.115,-.104*side))),
                    (A,V((B.x,B.y,-B.z))),(A,D)]:
            rod(p,q,.00176,0x4b4b53,'steel',n=6)
        for p in [A,B]:
            disc(p,Y,.026,.054,METAL,'steel',n=12)
            if side>0:rod(p,V((p.x,p.y,-p.z)),.0192,INK,'enamel',n=13)

def make():
    MATS[:]=['fuselage','enamel','wing','trim','steel','brass','black','glass',
        'leather','linen','bulb','tailplane','pontoon','wood']
    hull()
    wings()
    engine()
    floats()
