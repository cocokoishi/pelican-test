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
    # Fine recurved nape feathers. Each plume grows from a different point
    # on the crown. The directions fan out toward the lower cheek.
    section('Pip • nuchal plumes','crest')
    tuft=Random(3101)
    for j in range(193):
        a=tuft.uniform(-1.289,1.289)
        f=tuft.random()
        z=.158*sin(a)
        h=2.538+.163*cos(a)+.032*f
        l=.226+.184*tuft.random()**1.48
        apex=.041*tuft.random()+.012
        drop=.092+.124*(1-f)+abs(a)*.037
        mid=tuft.uniform(-.019,.018)
        def vane(u):
            sweep=sin(u*pi)
            return V((.092-l*u,h+apex*sweep-drop*(u**1.78)+.013*sin(5.7*u+j)*sweep,
                      z*(.91+.166*sweep)+mid*u+.012*sweep*sin(u*4+j)))
        d=tint(0xd9bca4,white,tuft.uniform(.56,1))
        feather([vane(i/9) for i in range(10)],tuft.uniform(.00155,.00574),d,
                (0,sin(a+.23),cos(a+.23)),.152,'crest',k=17,n=6,ridge=.072)

def gape(t):
    return 2.468-.222*t-.028*sin(pi*t)+.009*sin(2*pi*t)

def bill():
    section('Pip • culmen and nail','head')
    # Broad grey mantle, ochre midline, and a pink edge of living tissue
    # visible through the thinner flanks of the upper mandible.
    palette=ramp((0,0xa97969),(.143,0x82787c),(.284,0x949091),
        (.45,0xc8a699),(.677,0xe5bb90),(.812,0xf4b366),(.94,0xd4793f),(1,0xb93420))
    def paint(p,u,v):
        h=cos(v*TAU)
        k=abs(sin(TAU*v))
        c=palette(u)
        base=tint(c,0xc6d2c7,.49*smooth(.56,.116,u))
        trim=tint(0xa74034,0xee905d,.36+u*.52)
        root=smooth(.066,.137,u)*smooth(.573,.22,u)
        base=tint(base,0x77889a,.462*root)
        cortex=smooth(.436,.027,k)*smooth(-.073,.26,h)
        c=tint(base,0xf8cf94,cortex)
        c=tint(c,trim,.906*smooth(.09,.006,abs(k-.28))*cortex)
        c=tint(c,0xe6a86e,.847*smooth(.22,.026,h))
        return tint(c,0xcf493d,smooth(.123,.012,h)*.947)
    stations=[.0,.052,.107,.158,.204,.289,.42,.561,.711,.833,.89,.927,.958,.976,.989,1]
    widths=[.078,.146,.169,.155,.129,.106,.089,.078,.071,.068,.069,.069,.061,.049,.036,.017]
    depth=[.037,.055,.065,.068,.058,.05,.043,.039,.037,.033,.035,.035,.037,.042,.036,.016]
    def crosspoint(t,a):
        height=cos(a);side=sin(a)
        if height<0:height*=.109
        else:height=height**1.364*1.537
        folded=t*smooth(.917,1.,t)
        w=spline([(v,) for v in widths],parameter(t))[0]
        h=spline([(v,) for v in depth],parameter(t))[0]
        groove=exp(-((abs(a%pi)-.351)/.141)**2)+exp(-((abs(a%pi)-2.791)/.141)**2)
        gain=smooth(.089,.17,t)*smooth(.966,.912,t)
        relief=(-.0032*groove+.00082*sin(t*42.33+cos(a)*3.941))*gain
        return V((.127+1.275*t,gape(t)+.109*h+h*height-.029*folded+relief,w*side))
    def parameter(t):
        i=1
        while i<len(stations)-1 and t>stations[i]:i+=1
        return ((i-1)+(t-stations[i-1])/(stations[i]-stations[i-1]))/(len(stations)-1)
    rings=[]
    for i in range(121):
        u=i/120
        rings.append([(crosspoint(u,TAU*j/88),u,j/88) for j in range(88)])
    sweep(rings,paint,'beak')
    def taper(t):
        return .00023+sin(pi*t)**.561*(.0049+.0031*(1.-t))
    tube([crosspoint(t/80,0)-Y*.0017 for t in range(9,77)],taper,
        lambda p,u,v:tint(0xedd2a4,0xf7bc66,u),'horn',n=13,wide=Z,flatten=.869)
    # The nail has a rounded root, a cutting edge and a dark, pointed tip.
    tube([(1.262,2.291,0),(1.312,2.292,0),(1.372,2.281,0),(1.399,2.261,0),
          (1.407,2.233,0),(1.4,2.208,0),(1.384,2.19,0),(1.372,2.191,0)],
        lambda u:.0014+.0234*max(0,sin((.049+.951*u)*pi))**.746,
        lambda p,u,v:tint(0xf2943c,0xb62721,smooth(.29,.97,u)),'horn',
        n=28,steps=6,wide=Z,flatten=.932)
    section('Pip • tomia','head')
    seam=[]
    for i in range(81):
        t=.98*i/80
        a=crosspoint(t,pi*.5)
        seam.append([(V((a.x,gape(t)-.0038+.0084*cos(TAU*j/32),a.z*.971*sin(TAU*j/32))),t,j/32) for j in range(32)])
    sweep(seam,0x5d211b,'seam')
    for s in (-1,1):
        tube([crosspoint(i/100,s*1.33) for i in range(9,96)],lambda u:.00026+.00154*sin(pi*u),
             lambda p,u,v:tint(0xe9c598,0xc97045,u),'horn',n=6)
        tube([crosspoint(i/100,s*1.688) for i in range(6,99)],lambda u:.00038+.0038*sin(pi*u)**.644,
             lambda p,u,v:tint(0xb52f2d,0xdf6d51,u),'horn',n=7)
    section('Pip • gular membrane','pouch')
    # A gathered proximal sac gives way to taut pleats at the narrow end.
    belly=ramp((0,0xbd6a19),(.116,0xefaf1b),(.257,0xf4b82e),(.586,0xfec741),
               (.81,0xf9b731),(.903,0xe79024),(1,0xcc5c2c))
    rings=[]
    for i in range(115):
        u=i/114
        t=mix(-.079,.976,u)
        x=.127+1.275*t
        edge=gape(t)-.013
        width=spline([(.07,),(.169,),(.177,),(.146,),(.125,),(.109,),(.081,),(.062,),(.042,),(.017,)],u)[0]
        height=spline([(.047,),(.168,),(.241,),(.266,),(.246,),(.224,),(.182,),(.137,),(.101,),(.05,),(.012,)],u)[0]
        row=[]
        for j in range(126):
            a=j*TAU/126
            c=cos(a);w=sin(a)
            crease=c+.073*sin(4.14*u+.93*c)+.013*sin(17*u+5*c)
            fold=sin(crease*22.+5.61*u)+.572*sin(crease*37.-3.72*u)+.227*sin(crease*53.9+17*u)
            fold*=sin(pi*u)**.662
            texture=.0016*sin(78*u+13*c)+.00353*fold+.00136*cos(79*c+36*u)
            y=edge-.51*height+.49*height*c+.012*(u-.5)
            y+=texture*max(0,1.-abs(c))-.042*smooth(.178,.013,u)
            z=w*(width*(.993+.154*c)+texture)
            row.append((V((x,y,z)),u,.5+.5*c))
        rings.append(row)
    def membrane(p,u,v):
        base=tint(0xc0610d,belly(u),.658+.342*smooth(.0,.55,v))
        return tint(base,0xffe897,.258*smooth(.39,.875,v))
    sweep(rings,membrane,'pouch')
    for s in (-1,1):
        path0=[]
        for i in range(89):
            u=i/88
            t=mix(-.014,.977,u)
            x=.127+1.275*t
            ht=(.074-.039*u)*(.68+.32*smooth(.0,.154,u))*(1.-.81*smooth(.90,1.,u))
            half=spline([(.056,),(.175,),(.161,),(.134,),(.123,),(.104,),(.093,),
                (.079,),(.068,),(.046,),(.022,)],u)[0]
            z=(half-.011)*s
            path0.append([x,gape(t)-.474*ht-.0039,z,ht*.486,.021-.013*u])
        def lateral(p,u,v):
            y=cos(TAU*v)
            plane=tint(0x848796,0xd9aa86,smooth(.157,.816,u))
            plane=tint(plane,0x617585,smooth(.417,.19,u)*.43)
            low=tint(plane,0xf8be6d,smooth(-.364,-.904,y))
            return tint(low,0xc45746,smooth(.612,.98,y))
        loft('x',path0,lateral,'horn',n=24,steps=1,shape=.721)
        tube([V((x,y-h*.817,z+s*w*.61)) for x,y,z,h,w in path0],
             lambda u:.00079+.0049*sin(pi*u)**.5*(1-u*.611),0xf4ca73,'horn',n=7)

EYE=(.2245,2.556,.1712)
EYE_AXIS=(.425,.127,.901)

def eyes():
    section('Pip • orbital mantle','head')
    for s,side in [(-1,'L'),(1,'R')]:
        a=V((EYE[0],EYE[1],s*EYE[2]))
        n=V((EYE_AXIS[0],EYE_AXIS[1],s*EYE_AXIS[2])).normalized()
        u=V((n.z*s,0,-n.x*s)).normalized()
        v=n.cross(u)*s
        R=Matrix((u,v,n)).transposed()
        sclera='eye'+side
        iris='iris'+side
        centre=a-n*.014
        # The eye is buried in the skull. The visible cap is a continuation
        # of the globe rather than an extra disc stacked on the pupil.
        oval(centre-n*.0023,(.0342,.0338,.0336),0x60413c,'eye',orient=R,n=44,k=24,bone=sclera)
        oval(centre,(.0336,.0336,.0336),0x713528,'iris',orient=R,n=64,k=35,bone=iris)

        # The first few stations form a rolled lash line. The outer stations
        # blend into the uneven, featherless skin on the side of the head.
        stations=[
            (-.084,-.00063,0x672a2b,1.0),(-.037,.00086,0x5d2923,1.0),
            (.0,.00134,0x6e322c,1.),(.039,.00258,0xc57865,.982),
            (.102,.00321,0xe7b298,.912),(.161,.00244,0xefc7a7,.827),
            (.205,.00063,0xbd7b6b,.762),(.281,.00026,0xe3a580,.698),
            (.331,-.00003,0xe3ad8d,.631),(.451,.00167,0xf3bd90,.473),
            (.56,.00281,0xe9bb94,.296),(.67,.00147,0xfbd098,.179),
            (.81,-.00043,0xf6c987,.091),(.968,-.00258,0xe9bc86,.0),
            (1.13,-.0088,0xebb78c,.0)]
        pts=[];faces=[]
        count=88
        for j,(t,raise_by,pigment,mobility) in enumerate(stations):
            for i in range(count):
                k=TAU*i/count
                f=cos(k);g=sin(k)
                x=f*(.0306+.0321*t)
                y=g*((.0253 if g>0 else .0246)+.0326*t)*(1-.194*f*f)+.072*x+.00097
                natural=.00033*sin(k*4.0+1.13)+.00017*cos(k*7.)
                x+=natural*(.841+3.14*t)
                y+=natural*(.45+1.82*t)
                l=x*x+y*y
                globe=-.014+sqrt(max(.000006,.03384**2-l))
                cheek=-2.48*l+.00024*sin(i*1.371+j*.231)
                if g>.0:cheek+=.0034*g*smooth(.02,.38,t)
                d=max(globe,cheek)+raise_by
                d+=.00038*sin(11*k+t*8.)*smooth(0,.16,t)+.00029*sin(25*k+3.71*t)
                point=a+u*x+v*y+n*d
                pts.append((point,mobility,.5+.5*g))
                if j:
                    left=(j-1)*count+i;right=(j-1)*count+(i+1)%count
                    face=(left,right,right+count,left+count)
                    faces.append(tuple(reversed(face)) if s==1 else face)
        def color(p,l,theta):
            c=list(reversed([(w,tone) for t,h,tone,w in stations]))
            return ramp(*c)(l)
        add(pts,faces,color,'eyelid','head')
        # Interrupted folds at the temple, converging toward the bill.
        for j in range(4):
            row=[]
            for i in range(21):
                f=i/20
                x=-.047+.091*f+.009*j*sin(f*pi)
                y=.023+.004*j+.021*sin(pi*(.09+f*.817))+.0043*cos(2*pi*f)
                y+=.0011*sin(11*f+j)
                d=.0024-2.08*(x*x+y*y)+.0044*sin(f*pi)
                row.append(a+u*x+v*y+n*d)
            tube(row,lambda t:.00026+.00076*sin(t*pi),tint(0xd49167,0xf0c08a,j/3),
                'skin',n=6,bone='brow'+side)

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
        # At rest the upper arm is concealed between the breast and the
        # mantle. During a glide it carries the elbow away from the body.
        root=V((.046,1.624,.25*s))
        elbow=V((-.346,1.549,.335*s))
        section('Pip • humerus '+side,'humerus'+side)
        tube([root+V((.029,-.013,-s*.068)),root,root.lerp(elbow,.43),elbow,elbow+V((-.061,-.011,0))],
             lambda t:.066+.067*sin(pi*t),lambda p,u,v:tint(0xe2ddd4,white,.5+.45*sin(v*TAU)),
             'down',n=33,steps=7,wide=Z,flatten=1.114)
        joint='wrist'+side
        def fold(p,u,v):
            if p.x<-.391:return ('mantle'+side,'scapular'+side,smooth(-.391,-.952,p.x))
            if p.x<.194:return ('mantle'+side,joint,smooth(-.239,.133,p.x))
            return (joint,'palm'+side,smooth(.194,.587,p.x))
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
    direction=ankle-hip
    dist=direction.length
    direction.normalize()
    pole=V((-direction.y,direction.x,0)).normalized()
    thigh,tibia,tarsus=.275,.396,.372
    along=(dist*dist+thigh*thigh-(tibia+tarsus-.009)**2)/(2*dist*thigh)
    target=.761+.396*smooth(.931,.492,dist)
    along=min(.999999,max(along,cos(target)))
    knee=hip+thigh*(direction*along+pole*sqrt(1-along*along))
    direction=ankle-knee
    length=direction.length
    direction.normalize()
    pole=V((-direction.y,direction.x,0)).normalized()
    stride=(length*length+tibia*tibia-tarsus*tarsus)/(2*length)
    hock=knee+direction*stride-pole*sqrt(tibia*tibia-stride*stride)
    return hip,knee,hock,ankle

def foot(s,side):
    section('Pip • totipalmate foot '+side,'pedal'+side)
    p=pedal(s)
    def local(x,y,z):return p+V((x,y,z*s))
    loft('x',[(-.123,.071,0,.015,.021),(-.099,.071,0,.03,.038),
          (-.063,.068,0,.045,.054),(-.01,.054,.0,.042,.069),(.033,.047,0,.033,.06),
          (.073,.044,0,.019,.047),(.092,.043,0,.006,.022)],0xe48844,'sole',n=27,steps=3,
          warp=lambda q,u,v:p+q)
    # All four toes share the web. The short medial toe points inwards and
    # the longest digit bends over the front edge of the pedal block.
    paths=[
        [(-.087,.079,-.007),(-.09,.057,-.042),(-.084,.043,-.073),(-.071,.038,-.094),(-.037,.028,-.109)],
        [(-.082,.087,-.026),(-.024,.072,-.048),(.051,.052,-.065),(.096,.039,-.079),(.158,.028,-.097)],
        [(-.076,.091,0),(-.003,.072,.0),(.057,.054,.0),(.126,.042,.0),(.212,.014,.0)],
        [(-.081,.078,.032),(-.023,.066,.055),(.037,.049,.075),(.109,.042,.093),(.163,.022,.129)]]
    def digit(k,t):return local(*spline(paths[k],t))
    for k in range(3):
        rings=[]
        for i in range(32):
            t=i/31
            row=[]
            for j in range(34):
                a=TAU*j/34
                v=.5-.5*cos(a)
                bound=1.-(.191 if k==0 else .111)*sin(pi*v)**.741
                u=(.026+.953*t)*bound
                L=digit(k,u)
                R=digit(k+1,u)
                q=L.lerp(R,v)
                sink=.0113*sin(pi*t)*sin(pi*v)
                folds=sin(pi*v)*(.00184*sin(18*v-1.9*t)+.0011*sin(29*v+4*t))
                q.y+=sin(a)*(.00467+.0029*(1.-t))-sink+folds
                row.append((q,u,v))
            rings.append(row)
        def web(p,u,v):
            amber=tint(0xcc6337,0xe99855,smooth(.119,.88,u))
            return tint(amber,0xf7ad5d,.563*sin(pi*v))
        sweep(rings,web,'web')
    for k in range(4):
        thickness=.69 if k==0 else 1.018 if k==2 else .889
        def radius(u):
            section=spline([(.025,),(.026,),(.0183,),(.0191,),(.016,),(.014,),
                        (.015,),(.013,),(.0147,),(.0111,),(.004,)],u)[0]
            return thickness*(section+.00073*sin(49.2*u))
        points=[digit(k,i/30) for i in range(31)]
        tube(points,radius,lambda p,u,v:tint(0xd27242,0xe7a163,u),
            'toescale',n=15,wide=Z,flatten=.864)
        d=(points[-1]-points[-3]).normalized()
        # Small keratin nails curve down past the web margin.
        tip=points[-1]
        claw=[tip-.013*d,tip+.002*Y,tip+.019*d-Y*.004,tip+.029*d-Y*.013,tip+.031*d-Y*.019]
        tube(claw,lambda u:thickness*(.0012+.0084*cos(u*pi*.5)**.76),
             lambda p,u,v:tint(0xb0835b,0x543e35,u),'claw',n=13,steps=3,wide=Z,flatten=.704)

def legs():
    for s,side in [(-1,'L'),(1,'R')]:
        hip,knee,hock,ankle=solve(s)
        section('Pip • thigh '+side,'thigh'+side)
        axis=(knee-hip).normalized()
        pts=[hip-axis*.106+Y*.071,hip+Y*.036,hip.lerp(knee,.56),knee,knee+axis*.068]
        def thigh_r(u):
            return spline([(.078,),(.123,),(.135,),(.11,),(.054,)],u)[0]
        tube(pts,thigh_r,lambda p,u,v:tint(0xcdc4b6,white,.697+.228*cos(v*TAU)),
            'down',n=28,steps=5,wide=Z,flatten=1.116)
        oval(knee,(.108,.112,.092),0xe3dace,'down',n=22,k=14)
        # Tibia, covered in decreasing lengths of contour feathers down to
        # the exposed heel. The hock bends behind the concealed knee.
        section('Pip • leg '+side,'leg'+side)
        axis=(hock-knee).normalized()
        curve=[knee-.036*axis,knee,knee.lerp(hock,.32),knee.lerp(hock,.61),knee.lerp(hock,.78),hock-.041*axis]
        def muscle(u):
            return spline([(.052,),(.103,),(.111,),(.084,),(.061,),(.044,)],u)[0]
        tube(curve,muscle,lambda p,u,v:tint(0xece2d5,0xd89f6f,smooth(.619,1.,u)),
             'down',n=25,steps=6,wide=Z,flatten=1.079)
        section('Pip • tarsometatarsus '+side,'shin'+side)
        # One loft from the distal tibia to the sole avoids spherical caps at
        # the joints. Blend weights before and after each turning point.
        direction=(ankle-hock).normalized()
        toward=V((-direction.y,direction.x,0)).normalized()
        cross=direction.cross(toward).normalized()
        def centre(t):
            return hock.lerp(ankle,t)+toward*(.009*sin(pi*t))
        def radius(u):
            return spline([(.047,),(.047,),(.044,),(.038,),(.036,),(.034,),(.033,),
                    (.034,),(.036,),(.039,),(.039,)],u)[0]
        def bare(p,u,v):
            heat=.5+.337*sin(TAU*v)+.174*sin(127*u+cos(TAU*v)*.716)
            tone=tint(0xe39765,0xd68253,heat)
            back=smooth(.031,.29,u)*smooth(.939,.727,u)
            return tint(tone,0xa86e55,.226*back+.139*sin(v*TAU))
        base=pedal(s)
        samples=[(knee.lerp(hock,.41),.042),(knee.lerp(hock,.62),.051),
                 (knee.lerp(hock,.81),.049),(knee.lerp(hock,.929),.048),
                 (hock,.049)]
        samples+=[(centre(j/10),radius(j/10)) for j in range(1,10)]
        samples+=[(ankle,.044),
                  (base+V((-.075,.087,0)),.047),
                  (base+V((-.051,.072,0)),.047),
                  (base+V((-.019,.059,0)),.039),
                  (base+V((.017,.054,0)),.034)]
        def weight(p,u,v):
            k=u*(len(samples)-1)
            if k<7:return ('leg'+side,'shin'+side,smooth(1.74,5.713,k))
            return ('shin'+side,'pedal'+side,smooth(12.656,15.8,k))
        def width(t):return spline([(u,) for p,u in samples],t)[0]
        def flatten(t):return 1.069+.079*sin(t*pi)-.177*smooth(.706,.941,t)
        def tendon(p,u,v):
            # Narrow Achilles ridges with a relaxed transition into the heel.
            q=sin(TAU*v)
            ridge=exp(-((q+.919)/.136)**2)*.0039
            lift=smooth(.224,.43,u)*smooth(.82,.693,u)
            return p-ridge*toward*lift
        tube([p for p,u in samples],width,bare,'scale',n=32,steps=5,wide=Z,flatten=flatten,bone=weight,warp=tendon)
        if s==1:
            section('Pip • brass field band','shinR')
            t=.628
            for offset in [-.046,.046]:
                disc(centre(t+offset),direction,.0463,.005,0xd6a75f,'brass',32)
            disc(centre(t),direction,.0453,.033,0x9f7045,'brass',32)
            disc(centre(t),direction,.0459,.022,0x286457,'paint',32)
            for j in range(10):
                a=j*TAU/10
                ridge=toward*cos(a)+cross*sin(a)
                bead(centre(t)+ridge*.0454,.0026,0xd8a468,'brass',n=7)
        foot(s,side)

def make():
    plumage()
    bill()
    eyes()
    goggles()
    arms()
    legs()
    scarf()
