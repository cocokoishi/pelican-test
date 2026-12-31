"""Adult white pelican. Coordinates match the hand-built bicycle and web rig."""
from studio import *
from random import Random
from bicycle import pedal, gold, gilt, coal, cream, HANDS

rng=Random(9736)
snow=0xf7f1e8
white=0xfffaf0
pearl=0xdce3e6
shadow=0xb6b8b8
butter=0xffd596
coral=0xe16a2e
saffron=0xed9e4e
sherbet=0xf69043
poppy=0xb2191a
scarlet=0xa01116
wine=0x5a0f17
ink=0x27272c
night=0x13171c
peacock=0x484745
cocoa=0x54202b

def neck_rig(p,u,v):return ('chest','head',smooth(1.917,2.327,p.y))

def plumage():
    section('Pip • keel and mantle','chest')
    # Plump forward keel and a long narrowing rump. Set the origin of the
    # neck on the breast, leaving room behind it for the folded carpals.
    loft('x',[(-1.053,1.523,0,.016,.049),(-.911,1.521,0,.105,.174),
        (-.683,1.512,0,.203,.263),(-.452,1.494,0,.292,.334),
        (-.26,1.51,0,.341,.358),(-.046,1.547,0,.357,.357),
        (.103,1.577,0,.313,.31),(.236,1.621,0,.249,.219),
        (.302,1.675,0,.136,.143),(.32,1.699,0,.016,.013)],
        lambda p,u,v:tint(0xc8c5bd,snow,smooth(1.10,1.617,p.y)),'down',n=56,steps=5)
    section('Pip • neck and crown',neck_rig)
    def dye(p,u,v):
        rose=tint(0xf4e5d9,0xe7b89d,smooth(.13,-.141,p.x)*smooth(2.34,2.522,p.y))
        return tint(rose,white,.561+.351*cos(3*v*TAU)*sin(u*pi))
    loft('y',[(1.491,.063,0,.175,.198),(1.669,.078,0,.238,.276),
        (1.77,.116,0,.194,.232),(1.864,.132,0,.156,.18),
        (1.973,.116,0,.139,.142),(2.092,.062,0,.136,.136),
        (2.203,-.003,0,.142,.14),(2.311,-.019,0,.153,.141),
        (2.396,.016,0,.193,.162),(2.463,.069,0,.229,.184),
        (2.536,.107,0,.242,.198),(2.606,.117,0,.222,.184),
        (2.683,.105,0,.179,.151),(2.743,.092,0,.096,.086),
        (2.76,.079,0,.009,.01)],dye,'down',n=64,steps=5)
    section('Pip • tail fan','tail')
    for j in range(-9,10):
        t=j/9
        tip=V((-1.271+.078*abs(t),1.499+.054*t*t+rng.uniform(-.024,.021),.24*t))
        feather([(-.70,1.571,.144*t),(-1.013,1.551,.175*t),tip],
            rng.uniform(.038,.056),tint(0xcac8bb,white,rng.random()*.861),Z,.132,k=12,n=10,ridge=.099)
    for j in range(-7,8):
        t=j/7
        feather([(-.49,1.68,.069*t),(-.84,1.664,.168*t),
           (-1.112+.084*abs(t),1.589+.014*cos(j),.195*t)],.057,
           tint(pearl,white,rng.random()),Z,.187,k=12,n=10,ridge=.13)
    # Scattered long guard feathers emerge from the continuous crown.
    section('Pip • nuchal plumes','crest')
    for j in range(172):
        a=rng.uniform(-1.26,1.26)
        f=rng.random()
        z=.171*sin(a)
        h=2.537+.158*cos(a)+.047*f
        p=V((.043+.047*f,h-.022,z*.88))
        length=rng.uniform(.167,.332)*(.78+.22*cos(a))
        control=V((.002-length*.39,h+rng.uniform(-.011,.03),z*.951))
        mid=V((-.01-length*.674,h-.022+rng.uniform(-.024,.018),z*.91+rng.uniform(-.018,.018)))
        q=V((-.056-length,h-.114*(1-f)-abs(a)*.044+rng.uniform(-.091,.041),z*.86+rng.uniform(-.046,.046)))
        d=tint(0xdac3a7,white,rng.uniform(.53,1))
        feather([p,control,mid,q],rng.uniform(.0014,.0051),d,(0,sin(a+.38),cos(a+.38)),
                .231,'crest',k=13,n=5,ridge=.089)

def gape(t):
    return 2.468-.222*t-.028*sin(pi*t)+.009*sin(2*pi*t)

def bill():
    section('Pip • culmen and nail','head')
    # Cross-sections of the horny upper bill are nearly triangular at the
    # bridge, flattening toward a widened, hooked nail.
    rgb=ramp((0,0xc96634),(.134,0xd78058),(.27,0xd99b71),(.57,0xe5a86d),
        (.82,0xefaf5a),(.92,0xd77836),(1,0xac3820))
    def paint(p,u,v):
        h=cos(v*TAU)
        side=tint(rgb(u),0xb25237,.29+.22*sin(u*71.6))
        mid=tint(rgb(u),0xf9d984,.31+.18*h)
        c=tint(side,mid,smooth(.05,.96,h))
        grey=smooth(.81,.441,u)*smooth(-.24,.29,h)*(1-smooth(.62,.98,h))
        return tint(c,0x9c9391,.452*grey)
    stations=[.0,.052,.107,.158,.204,.289,.42,.561,.711,.833,.89,.927,.958,.976,.989,1]
    widths=[.073,.151,.17,.149,.123,.106,.087,.076,.069,.064,.064,.066,.058,.049,.036,.017]
    depth=[.037,.059,.069,.069,.058,.05,.043,.039,.037,.033,.035,.035,.037,.042,.036,.016]
    def crosspoint(t,a):
        height=cos(a);side=sin(a)
        if height<0:height*=.109
        else:height=height**1.356*1.52
        folded=t*smooth(.917,1.,t)
        w=spline([(v,) for v in widths],parameter(t))[0]
        h=spline([(v,) for v in depth],parameter(t))[0]
        return V((.127+1.275*t,gape(t)+.109*h+h*height-.029*folded,w*side))
    def parameter(t):
        i=1
        while i<len(stations)-1 and t>stations[i]:i+=1
        return ((i-1)+(t-stations[i-1])/(stations[i]-stations[i-1]))/(len(stations)-1)
    rings=[]
    for i in range(81):
        u=i/80
        rings.append([(crosspoint(u,TAU*j/52),u,j/52) for j in range(52)])
    sweep(rings,paint,'horn')
    tube([crosspoint(t/52,0)+Y*.001 for t in range(7,52)],lambda u:.0039+.0059*(1-u),
        lambda p,u,v:tint(0xf5d4a2,0xed9150,u),'horn',n=11,wide=Z,flatten=.597)
    # A convex nail bends over the end of both jaws.
    tube([(1.307,2.297,0),(1.356,2.294,0),(1.398,2.269,0),
          (1.414,2.232,0),(1.403,2.197,0),(1.389,2.186,0)],
        lambda u:.002+.0253*max(0,sin((.203+.797*u)*pi))**.566,
        lambda p,u,v:tint(0xec8b38,0xbd3920,u),'horn',n=20,steps=5,wide=Z,flatten=.892)
    section('Pip • tomia','head')
    # The gape line follows the articulation. Its depth changes with opening.
    seam=[]
    for i in range(77):
        t=.981*i/76
        a=crosspoint(t,pi*.5)
        seam.append([(V((a.x,gape(t)-.0026+.0076*cos(TAU*j/32),a.z*.968*sin(TAU*j/32))),t,j/32) for j in range(32)])
    sweep(seam,0x63251e,'seam')
    for s in (-1,1):
        tube([crosspoint(i/82,s*1.245) for i in range(9,79)],lambda u:.004*(1.-u*.37),
             lambda p,u,v:tint(0xe7bd90,0xa45736,u),'horn',n=6)
        tube([crosspoint(i/82,s*1.904) for i in range(6,80)],lambda u:.0047*(1.-u*.53),
             lambda p,u,v:tint(0xc23f30,0xe99663,u),'horn',n=6)
        tube([crosspoint(i/82,s*.538) for i in range(14,72)],lambda u:.0032*(1.-u*.48),
             0xc2794c,'horn',n=6)
    section('Pip • gular membrane','pouch')
    # Fine longitudinal pleats in the membrane. Larger folds fan toward the
    # thinner distal end and crowd together near the hinge.
    belly=ramp((0,0xcf7721),(.16,0xec9e1d),(.34,0xffb32b),(.65,0xf8b72c),(.88,0xe59625),(1,0xd4662d))
    rings=[]
    for i in range(80):
        u=i/79
        t=mix(-.058,.979,u)
        x=.127+1.275*t
        edge=gape(t)-.016
        width=spline([(.063,),(.166,),(.168,),(.142,),(.117,),(.095,),(.076,),(.058,),(.034,),(.012,)],u)[0]
        height=spline([(.046,),(.167,),(.277,),(.294,),(.263,),(.223,),(.181,),(.136,),(.101,),(.051,),(.012,)],u)[0]
        row=[]
        for j in range(92):
            a=j*TAU/92
            c=cos(a)
            w=sin(a)
            fold=(sin(c*42.+5.61*u)+.61*sin(c*62.-3.72*u)+.21*sin(c*118+17*u))*sin(pi*u)
            y=edge-.499*height+.5*height*c+.0029*fold*(1.-abs(c))-.034*smooth(.146,.0,u)
            z=width*w*(.981+.081*c+.018*fold+.0068*sin(38*u+.73*c))
            row.append((V((x,y,z)),u,j/92))
        rings.append(row)
    def membrane(p,u,v):
        side=.5+.5*cos(v*TAU)
        return tint(tint(0xbc4e1c,belly(u),.771+.146*side),0xffcf56,.23*side)
    sweep(rings,membrane,'pouch')
    # Lower bony mandible sits on the flexible membrane. Sculpt a blue-grey
    # lateral plane with a salmon-coloured lip and a golden lower rim.
    for s in (-1,1):
        path0=[]
        for i in range(73):
            u=i/72
            t=mix(-.005,.977,u)
            x=.127+1.275*t
            ht=(.072-.036*u)*(.68+.32*smooth(.0,.137,u))*(1.-.81*smooth(.90,1.,u))
            half=spline([(.065,),(.178,),(.158,),(.135,),(.12,),(.101,),(.093,),(.077,),
                (.063,),(.051,),(.025,)],u)[0]
            z=(half-.015)*s
            path0.append([x,gape(t)-.472*ht-.003,z,ht*.46,.021-.009*u])
        def lateral(p,u,v):
            y=cos(TAU*v)
            sl=tint(0x998686,0xe2a17b,smooth(.08,.808,u))
            return tint(tint(sl,0xfccc81,smooth(-.61,-.94,y)),0xb94134,smooth(.72,.96,y))
        loft('x',path0,lateral,'horn',n=18,steps=1,shape=.621)
        tube([V((x,y-h*.76,z+s*w*.63)) for x,y,z,h,w in path0],
             lambda u:.0029+.0048*(1-u),0xe9b54c,'horn',n=6)

def eyes():
    section('Pip • orbital skin','head')
    for s,side in [(-1,'L'),(1,'R')]:
        a=V((.227,2.565,.154*s))
        n=V((.481,.094,.871*s)).normalized()
        R=Z.rotation_difference(n).to_matrix()
        # The yellow orbital skin continues on the facial surface.
        oval(a-.014*n,(.077,.068,.044),0xe6ac58,'skin',orient=R,n=36,k=21)
        for j in range(4):
            r=.037+.0044*j
            hoop(a+n*(.026-.0037*j),r,.00439,
                 tint(0x8c574c,0xf3b575,j/3),'skin',axis=n,k=36,n=7,
                 warp=lambda p,u,v:p+Y*(.0017*sin(u*38.33+j)))
        eye='eye'+side
        iris='iris'+side
        b=a+.024*n
        oval(b,(.036,.034,.015),0x2f191a,'eye',orient=R,n=30,k=17,bone=eye)
        oval(b+.002*n,(.034,.032,.016),0xe5e0d1,'eye',orient=R,n=30,k=19,bone=eye)
        d=b+.013*n+V((.002,0,-.001*s))
        oval(d,(.0302,.0302,.009),0x393730,'eye',orient=R,n=32,k=17,bone=iris)
        oval(d+.003*n,(.028,.028,.008),0xabbfc0,
             'iris',orient=R,n=32,k=19,bone=iris)
        oval(d+.008*n,(.0172,.0172,.007),0x100c0b,
             'pupil',orient=R,n=28,k=15,bone=iris)
        bead(d+.013*n+V((.006,.012,.002*s)),.00329,0xfdfef3,'light',iris,n=12)
        bead(d+.015*n+V((.014,.008,.002*s)),.00213,0x99c2d3,'light',iris,n=9)
        tube([a+V((-.041,.019,s*.032)),a+V((-.021,.031,s*.032)),
              a+V((.017,.034,s*.022)),a+V((.038,.024,-s*.002))],
              lambda u:.002+.0043*sin(pi*u),0xd3a067,'skin',n=8,steps=4,bone='brow'+side)


def goggles():
    section('Pip • brass flight goggles','head')
    pts=[]
    for i in range(59):
        a=1.01+(TAU-2.02)*i/58
        pts.append(V((.101+.237*cos(a),2.607+.089*cos(a),.193*sin(a))))
    tube(pts,.033,0x512b20,'leather',n=14,wide=Y,flatten=.35)
    for sign in (-1,1):
        hem=[V((.101+(p.x-.101)*1.026,p.y+sign*.026,p.z*1.025)) for p in pts]
        tube(hem,.0031,0x865335,'leather',n=6)
        for i in range(1,len(hem)-2,2):
            p=hem[i]+V((0,-.004*sign,0))
            q=hem[i+1]+V((0,-.004*sign,0))
            a=p.lerp(q,.057);b=p.lerp(q,.899)
            rod(a,b,.00137,0xe8b674,'thread',5,bevel=0)
    for s in (-1,1):
        n=V((.61,.742,.353*s)).normalized()
        p=V((.206,2.692,.103*s))
        R=Z.rotation_difference(n).to_matrix()
        disc(p-.018*n,n,.109,.059,0x3c211c,'leather',36)
        hoop(p-.036*n,.101,.014,0x623625,'leather',axis=n,k=44,n=9)
        disc(p+.006*n,n,.097,.042,0xb27b3e,'brass',42)
        hoop(p+.026*n,.089,.0053,0x271714,'tyre',axis=n,k=52,n=8)
        oval(p+.021*n,(.085,.085,.027),0x388091,'glass',orient=R,n=40,k=23)
        hoop(p+.028*n,.095,.004,gilt,'brass',axis=n,k=51,n=8)
        hoop(p+.017*n,.097,.0029,gold,'brass',axis=n,k=51,n=7)
        for j in range(10):
            a=TAU*j/10
            bead(p+R@V((.098*cos(a),.098*sin(a),.009)),.0041,gilt,'brass',n=7)
        tab=V((.128,2.645,.193*s))
        disc(tab,Z,.038,.039,0x673525,'leather',24)
        disc(tab+Z*.021*s,Z,.022,.008,0xc69148,'brass',20)
        disc(tab+Z*.026*s,Z,.012,.005,0x93653c,'brass',14)
        rod(tab+Z*.029*s+Y*.007,tab+Z*.029*s-Y*.007,.0019,coal,'chrome',6)
        tube([(.093,2.60,s*.209),(.082,2.65,s*.193),(.046,2.642,s*.183),
             (.059,2.586,s*.201),(.093,2.60,s*.209)],.0041,gold,'brass',n=7,steps=4)
        rod((.065,2.611,s*.207),(.111,2.621,s*.208),.0039,gilt,'brass',8)
    tube([(.251,2.679,-.055),(.281,2.708,0),(.251,2.679,.055)],.011,0x834824,'leather',n=11,steps=6)

def scarf():
    section('Pip • knotted scarf','chest')
    # Flattened irregular folds follow the neck instead of concentric tubes.
    for layer in range(2):
        rings=[]
        for i in range(72):
            a=TAU*i/72
            h=1.865+.046*layer+.021*sin(a+layer*2.438)+.01*sin(3.872*a)*sin(.5*a)
            x=.113+.166*cos(a)
            y=h+.036*cos(a)
            z=.169*sin(a)
            row=[]
            for j in range(16):
                t=TAU*j/16
                r=.023*cos(t)+(.02-.006*layer)+.014*cos(3*a-.527*t+layer)*sin(t*.5)
                row.append((V((x+r*cos(a),y+.054*sin(t),z+r*sin(a))),i/72,j/16))
            rings.append(row)
        sweep(rings,[0x98111a,0xc3211c,0xb8141a][layer],'velvet',loop=True)
    rings=[]
    for i in range(29):
        u=i/28
        row=[]
        for j in range(96):
            a=TAU*j/96
            wave=sin(a*2+.21+1.44*u)
            crease=sin(17*u+2*sin(2*a+.68)+.513*cos(9*a+7.16*u))
            r=.177+.029*sin(pi*u)+.019*(1-u)+.0094*crease+.0048*wave+.00599*sin(6.192*u+7*a)
            y=1.815+.176*u+.048*cos(a)+.024*sin(2*a-.59+u*1.55)+.004*sin(7*a+.99*u)
            row.append((V((.118+r*cos(a),y,r*sin(a))),u,j/96))
        rings.append(row)
    sweep(rings,lambda p,u,v:tint(0xc9231b,0x971017,.62+.22*cos(u*16)),'velvet')
    tube([(-.016,1.905,.111),(-.104,1.916,.142),(-.144,1.971,.134),
          (-.119,1.993,.103),(-.054,1.93,.091)],.055,poppy,'velvet',n=16,steps=5)
    oval((-.12,1.932,.102),(.086,.076,.081),poppy,'velvet',-.57,n=28)
    for j in range(2):
        length=[1.617,1.371][j]
        section('Pip • streamer '+str(j))
        def skin(p,u,v):
            t=clamp(u)*10
            a=min(9,int(t))
            return ('silk%d_%02d'%(j,a),'silk%d_%02d'%(j,a+1),t-a)
        def sample(u,v,r):
            y=1.923+.128*(1-exp(-4.126*u))+.069*sin(6.4*u+.56*j)*u
            y+=u*(.04 if j==0 else -.104)
            z=.088+(.087 if j==0 else -.123)*u+.072*sin(4*u+.64*j)
            a=.513*sin(3.7*u+1.54*j)
            w=v*(.082 if j==0 else .061)*(.692+.371*sin(u*2.41))
            h=r+.012*sin(pi*v+.71*u)+.0061*sin(7.72*v-6*u)+.0022*sin(u*16+v*14)
            return V((-.128-length*u+.067*(1-abs(v))*u**11,y+w*cos(a)-h*sin(a),z+w*sin(a)+h*cos(a)))
        rings=[]
        for i in range(80):
            u=i/79
            rings.append([(sample(u,cos(TAU*j/30),.0041*sin(TAU*j/30)),u,j/30) for j in range(30)])
        sweep(rings,lambda p,u,v:tint(0x991219,0xcb2e1a,.18+.76*sin(v*TAU+1.22)**2),
              'silk',skin)
        for v in [-.959,.959]:
            tube([sample(i/79,v,0) for i in range(80)],.0027,0xe6a546,'thread',n=5,bone=skin)
        for u in [.888,.902,.973]:
            for sign in [-1,1]:
                tube([sample(u,i/20-1,.0039*sign) for i in range(41)],.0031,
                    0xe4b978 if u!=.902 else 0xf5df9c,'thread',n=5,
                    bone=lambda p,t,v:skin(p,u,v))
        for i in range(16):
            a=sample(.998,rng.uniform(-1,1),0)
            tube([a,a+V((rng.uniform(-.03,-.008),rng.uniform(-.008,.008),rng.uniform(-.008,.008)))],
                .0009,poppy,'thread',n=4,bone='silk%d_10'%j)

def arms():
    wing=[
        (-1.159,1.481,.127,.009,.009),(-1.049,1.471,.146,.058,.047),
        (-.879,1.464,.211,.115,.076),(-.681,1.485,.268,.157,.105),
        (-.46,1.531,.309,.187,.126),(-.239,1.574,.33,.204,.127),
        (-.039,1.607,.334,.164,.119),(.12,1.523,.362,.139,.086),
        (.276,1.398,.361,.103,.065),(.422,1.306,.343,.079,.067),
        (.569,1.272,.315,.051,.053),(.661,1.254,.302,.026,.039),
        (.689,1.246,.301,.012,.018)]
    for s,side in [(-1,'L'),(1,'R')]:
        joint='wrist'+side
        def fold(p,u,v):
            if p.x<-.391:return ('chest','tail',smooth(-.391,-.952,p.x))
            if p.x<.194:return ('chest',joint,smooth(-.192,.194,p.x))
            return (joint,'root',smooth(.194,.646,p.x))
        def skin(u,t,offset=0):
            x,y,z,h,w=spline(wing,clamp(u/12))
            return V((x,y+cos(t)*(h+offset),s*(z+sin(t)*(w+offset))))
        def dye(p,u,v):
            return tint(tint(ink,pearl,smooth(-.824,-.737,p.x)),night,smooth(.365,.511,p.x))
        section('Pip • wing '+side,fold)
        rings=[]
        for i in range(73):
            rings.append([(skin(i/6,j*TAU/40),i/72,j/40) for j in range(40)])
        sweep(rings,dye,'down')
        def blade(begin,end,root,tip,width,height,col):
            rings=[]
            steps=15
            n=12
            for i in range(steps+1):
                u=i/steps
                t=mix(root,tip,u)+.063*sin(pi*u)
                r=width*(.013+.99*sin(pi*(.189+.811*u))**.56)
                o=mix(-.018,height,smooth(.06,.846,u))
                row=[]
                for j in range(n):
                    a=j*TAU/n;w=cos(a);v=sin(a)
                    h=o+r*(.021*v+.029*(1-w*w))+.0057*(1.-w)*sin(pi*u)
                    p=skin(mix(begin,end,u)-.064*r*w,t+w*r,h)
                    row.append((p,u,.5+.5*w))
                rings.append(row)
            def dyed(p,u,v):return tint(col,0xe2d5c1,.135*u) if col!=night else tint(night,peacock,.37*u)
            sweep(rings,dyed,'vane')
        # Primary and secondary flight feathers.
        for i in range(11):
            t=i/10
            blade(3.98+.2*t,.026+2.56*t,.04+2.58*t,.089+2.83*t,.241,.027,night)
        # Scapulars and coverts overlap diagonally. The greater coverts run
        # parallel to the first row, the shorter ones turn over the elbow.
        for row in range(6):
            count=13+row//2
            for i in range(count):
                t=(i+rng.uniform(-.17,.17))/(count-1)
                b=4.631+.547*row+.1*sin(t*TAU)
                e=.967+.78*row+1.401*t+.33*sin(pi*t)+rng.uniform(-.226,.17)
                root=-.19+2.634*t
                tip=-.103+3.074*t+.065*row
                width=rng.uniform(.217,.315)*(1-row*.028)
                f=rng.random()
                blade(b,e,root,tip,width,.035+.002*row+.008*f,tint(0xdddacf,0xfffdfa,f))
        for i in range(12):
            t=i/11
            blade(6.02+rng.random()*.55,10.20-.83*t+rng.uniform(-.284,.17),-.12+2.81*t,.121+2.971*t,
                rng.uniform(.23,.315),.022,tint(pearl,white,rng.random()))
        for i in range(10):
            t=i/9
            blade(6.03,8.278-.69*t+rng.random()*.45,.13+2.613*t,.002+3.33*t,.302,.029,tint(pearl,snow,rng.random()))
        # Dark primary tips close around the brake hoods.
        for j in range(8):
            t=j/7
            z=(.23+.148*t)*s
            feather([(.277,1.362-.026*t,.369*s),(.496,1.328-.043*t,s*(.256+.13*t)),
              (.65,1.292-.022*t,z),(.73-.028*t,1.254-.019*t,z),(.71-.039*t,1.185+rng.random()*.027,z)],
              .036-.008*t,lambda p,u,v:tint(0x4f4f50,night,smooth(.26,.94,u)),Z,.437,fold,22,12)
def solve(s):
    hip=V((-.222,1.282,s*.178))
    ankle=pedal(s)+V((-.082,.105,0))
    d=ankle-hip
    length=sqrt(.504**2-(d.length*.5)**2)
    knee=hip+d*.5+V((-d.y,d.x,0)).normalized()*length
    return hip,knee,ankle

def legs():
    for s,side in [(-1,'L'),(1,'R')]:
        hip,knee,ankle=solve(s)
        section('Pip • leg '+side,'leg'+side)
        D=(knee-hip).normalized()
        tube([hip-D*.153,hip-D*.09,hip,knee-D*.168,knee-D*.052,knee],lambda u:.063*sin(u*pi)+.058,
            lambda p,u,v:tint(snow,0xffc462,smooth(.63,.98,u)),'down',
            n=20,steps=3,wide=Z,flatten=1.164)
        section('Pip • hock '+side,'shin'+side)
        bead(knee,.066,saffron,'sole',n=22)
        tube([knee,knee.lerp(ankle,.41),ankle],lambda u:.036+.013*(1-u)+.009*cos(6*u),
            lambda p,u,v:tint(saffron,coral,u),'sole',n=16,steps=5)
        for i in range(6):
            u=.69+.047*i
            hoop(knee.lerp(ankle,u),.036+.018*(1-u)+.009*cos(6*u),.0031,0xf07831,
                'sole',axis=ankle-knee,k=13,n=5)
        section('Pip • foot '+side,'pedal'+side)
        p=pedal(s)
        oval(p+V((-.066,.077,0)),(.071,.073,.063),coral,'sole',.27,n=16,k=9)
        loft('x',[(-.115,.072,0,.021,.032),(-.071,.067,0,.049,.061),
          (-.01,.055,0,.039,.074),(.079,.047,0,.031,.106),(.141,.038,0,.025,.119),
          (.173,.035,0,.018,.103),(.196,.032,0,.004,.087)],sherbet,'sole',n=22,steps=3,
          warp=lambda q,u,v:p+q-X*(.051*abs(sin(TAU*v)*.93)*u**6+.034*abs(sin(TAU*v*2.0))*u**6))
        for t in [-1,0,1]:
            d=abs(t)
            tube([p+V((-.081,.087,.034*t)),p+V((.011,.072,.061*t)),
             p+V((.131-.025*d,.055,.104*t)),p+V((.203-.046*d,.032,.119*t))],
             lambda u:.009+.018*(1-u**3),0xff9c26,'sole',n=10,steps=4,wide=Z)
            oval(p+V((.197-.047*d,.029,.119*t)),(.018,.013,.013),0xe66b23,
                'sole',-.31,n=9,k=6)
        if s==1:
            section("Pip • leg ring","shinR")
            t=.675
            disc(knee.lerp(ankle,t),ankle-knee,.056,.029,gold,'brass',16)
            disc(knee.lerp(ankle,t),ankle-knee,.057,.016,0x396353,'paint',16)
def make():
    plumage()
    bill()
    eyes()
    goggles()
    arms()
    legs()
    scarf()
