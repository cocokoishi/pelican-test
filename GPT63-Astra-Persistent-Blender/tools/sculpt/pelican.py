"""A white pelican in a wind tunnel. All components share the bicycle frame."""
from studio import *
from random import Random
from bicycle import pedal, gold, gilt, coal, cream, HANDS

rng=Random(716)
snow=0xfff8e8
white=0xfffefa
pearl=0xe7e9ef
shadow=0xb9c5d8
butter=0xffda8a
coral=0xf97836
saffron=0xffb435
sherbet=0xff8f39
poppy=0xe52622
scarlet=0xc31322
wine=0x841b2b
ink=0x1a2942
night=0x111d37
peacock=0x354c65
cocoa=0x572634

def down_gradient(p,u,v):
    return tint(0xc8d4e1,snow,smooth(1.12,1.65,p.y))

def plumage():
    section('Pip • mantle','chest')
    loft('x',[(-.974,1.704,0,.012,.031),(-.843,1.621,0,.131,.164),
        (-.67,1.565,0,.239,.276),(-.468,1.543,0,.32,.347),(-.238,1.537,0,.376,.373),
        (-.022,1.558,0,.353,.348),(.186,1.601,0,.279,.261),(.28,1.62,0,.168,.151),
        (.309,1.655,0,.009,.019)],down_gradient,'down',n=44,steps=4)
    section('Pip • rudder','tail')
    for j in range(-6,7):
        t=j/6
        d=abs(t)
        c=ink if d>.58 else 0xeff1f2
        end=V((-1.286+.114*d,1.787+.066*(1-d),.264*t))
        feather([(-.54,1.57,.142*t),(-.96,1.57+.072*(1-d),.199*t),end],
            .080,lambda p,u,v:tint(peacock,c,smooth(0,.82,u)),Z,.305,k=10)
    for j in range(-4,5):
        t=j/4
        feather([(-.516,1.67,.128*t),(-.779,1.73,.18*t),(-1.107+.12*abs(t),1.842,.208*t)],
            .085,white,Z,.30,k=9)
    section('Pip • neck',lambda p,u,v:('chest','head',smooth(1.83,2.124,p.y)))
    loft('y',[(1.48,-.096,0,.228,.218),(1.67,-.009,0,.252,.252),
        (1.822,.003,0,.238,.218),(1.969,-.041,0,.187,.182),
        (2.112,-.014,0,.234,.211),(2.278,.049,0,.323,.297),
        (2.417,.059,0,.32,.283),(2.54,.046,0,.249,.238),
        (2.61,.019,0,.164,.163),(2.664,.002,0,.014,.013)],
        lambda p,u,v:tint(white,0xffeaca,smooth(2.42,2.655,p.y)),'down',n=48,steps=4)
    section('Pip • crest','head')
    for s in [-1,1]:
        for j in range(3):
            f=j/2
            feather([(-.073,2.345-.111*f,s*(.181-.036*f)),
                (-.206,2.343-.137*f,s*(.167-.043*f)),
                (-.312+.041*f,2.307-.146*f,s*(.057-.024*f))],
                .061-.017*f,snow,Y,.38,'head',11,12)
    for j in range(-5,6):
        t=j/5
        feather([(.015,2.519,.156*t),(-.172,2.606-.084*t*t,.17*t),
            (-.475+.215*t*t,2.623-.135*t*t+.035*sin(j*2),.143*t)],
            .074,tint(snow,0xffc363,.23+.2*sin(j)),Z,.405,'crest',13,12)
    for j in range(-3,4):
        t=j/3
        feather([(.047,2.515,.108*t),(-.11,2.655-.036*t*t,.143*t),
            (-.42+.128*t*t,2.758-.10*t*t+.052*sin(4*j),.189*t)],
            .067,tint(white,0xffce63,.34),Z,.57,'crest',11)

def bill():
    section('Pip • gape','head')
    shade=ramp((0,0x96182a),(.24,0x6e2331),(.79,0x9f2921),(1,0x93182a))
    loft('x',[(.052,2.228,0,.01,.081),(.152,2.208,0,.043,.265),(.287,2.179,0,.035,.224),
        (.435,2.169,0,.033,.175),(.898,2.158,0,.02,.1),(1.224,2.146,0,.007,.052),
        (1.296,2.141,0,.004,.009)],lambda p,u,v:shade(u),'beak',n=26)
    section('Pip • upper mandible')
    ridge=ramp((0,0xf1962a),(.18,0xffba3e),(.46,0xffc246),(.75,0xffa325),(.91,0xff6a1f),(1,0xcc3222))
    def upper(p,u,v):
        top=smooth(-.64,.77,cos(TAU*v))
        return tint(tint(0xd34b21,ridge(u),.55),ridge(u),top)
    loft('x',[(.058,2.236,0,.028,.155),(.147,2.236,0,.039,.256),
        (.227,2.228,0,.058,.261),(.302,2.233,0,.067,.228),(.391,2.233,0,.065,.175),
        (.532,2.223,0,.059,.135),(.912,2.21,0,.044,.109),
        (1.168,2.199,0,.038,.078),(1.247,2.188,0,.043,.064),
        (1.286,2.168,0,.051,.048),(1.301,2.137,0,.031,.029),(1.302,2.114,0,.006,.006)],
        upper,'beak',n=42,steps=4,shape=.78)
    tube([(.259,2.267,0),(.343,2.302,0),(.481,2.289,0),(.902,2.253,0),
        (1.18,2.236,0),(1.241,2.23,0),(1.278,2.209,0)],lambda u:.005+.009*sin(pi*u),
        0xffdc70,'beak',n=10,steps=4,wide=Z,flatten=.66)
    # Mobile gular sac. Creases follow the expansion of the lower mandible.
    section('Pip • gular pouch','pouch')
    sac=ramp((0,0xf6912b),(.16,0xffaa29),(.37,0xff951d),(.69,0xff8f26),(1,0xf99828))
    def under(p,u,v):
        top=smooth(-.85,.79,cos(v*TAU))
        return tint(0xe8412b,sac(u),.35+.65*top)
    def crease(p,u,v):
        a=cos(TAU*v)
        p.z*=1+.009*sin(a*27+u*3)*sin(pi*u)**2
        return p
    loft('x',[(-.005,2.15,0,.078,.142),(.094,2.109,0,.122,.252),
        (.222,2.03,0,.168,.27),(.36,2.002,0,.168,.252),
        (.567,2.008,0,.146,.192),(.811,2.041,0,.103,.127),
        (1.046,2.087,0,.059,.083),(1.208,2.116,0,.033,.059),(1.276,2.13,0,.016,.034),
        (1.292,2.131,0,.008,.005)],under,'beak',n=46,steps=5,warp=crease)
    for s in (-1,1):
        lip=[(.047,2.248,.288*s),(.116,2.22,.294*s),(.228,2.176,.274*s),
             (.396,2.15,.192*s),(.592,2.14,.131*s),(.87,2.141,.081*s),
             (1.143,2.145,.056*s),(1.25,2.147,.048*s)]
        tube(lip,lambda u:.002+.008*sin(pi*(.18+.82*u))**.6,0x9c3631,'beak',n=9,steps=5,bone='head')
        tube([V(p)-Y*.021 for p in lip],lambda u:.003+.016*sin(pi*(.11+.89*u))**.55,
            0xffc83b,'beak',n=9,steps=5)
        tube([( .267,2.263,.241*s),(.326,2.261,.213*s),(.46,2.241,.152*s),(.751,2.216,.121*s),
            (1.08,2.198,.087*s),(1.176,2.187,.078*s)],lambda u:.001+.005*sin(pi*u),
            0xf28a27,'beak',n=6,steps=4,bone='head')
        oval((.359,2.261,.184*s),(.032,.0065,.007),0xb7521e,'beak',-.21,n=12,k=7,bone='head')
        for i in range(6):
            u=i/5
            oval((.211+.032*i,2.094-.021*sin(pi*u),(.247-.022*u)*s),
                (.009,.0037,.0036),0xffbb43,'beak',-.14,n=7,k=4)

def eyes():
    section('Pip • eyes','head')
    for s,side in [(-1,'L'),(1,'R')]:
        n=V((.629,.026,.777*s)).normalized()
        a=V((.239,2.36,.215*s))
        R=Z.rotation_difference(n).to_matrix()
        eye='eye'+side
        oval(a-.031*n,(.141,.133,.056),0xffe4ab,'down',orient=R,n=30,k=19)
        oval(a-.018*n,(.126,.119,.051),0xfff2ce,'down',orient=R,n=30,k=18)
        oval(a-.003*n,(.107,.101,.044),0x572834,'eye',orient=R,n=32,k=18,bone=eye)
        oval(a+.003*n,(.101,.095,.045),0xfffcf3,'eye',orient=R,n=32,k=20,bone=eye)
        iris='iris'+side
        b=a+.039*n+V((.014,-.003,-.011*s))
        oval(b,(.071,.077,.018),0x112238,'eye',orient=R,n=30,k=17,bone=iris)
        oval(b+.004*n,(.063,.069,.019),
            lambda p,u,v:tint(0x34b7bb,0x193746,smooth(.04,.65,u)),'eye',orient=R,n=28,k=16,bone=iris)
        oval(b+.013*n,(.046,.053,.016),0x071426,'pupil',orient=R,n=28,k=16,bone=iris)
        bead(b+.025*n+R@V((.021,.028,0)),.014,white,'light',iris,n=14)
        bead(b+.028*n+R@V((-.016,-.006,0)),.005,0x99e6fd,'light',iris)
        # Swept expressive brows, a daub of warm colour at the hinge.
        tube([a-.097*X+.087*Y+.014*n+Z*s*.037,a+.002*X+.111*Y+.014*n,
            a+.072*X+.094*Y-.036*n-.041*Z*s],lambda u:.003+.013*sin(pi*u),
            0x674034,'down',n=10,steps=6,bone='brow'+side)
        oval((.087,2.253,.288*s),(.049,.022,.013),0xf49756,'down',-.34,n=18,k=10)

def goggles():
    section('Pip • flying goggles','head')
    # Hand-stitched curved leather strap, tucked underneath each brass bezel.
    pts=[]
    for i in range(42):
        a=1.01+(TAU-2.02)*i/41
        pts.append(V((.04+.334*cos(a),2.501+.081*cos(a),.268*sin(a))))
    tube(pts,.051,0x5a2a29,'leather',n=14,wide=Y,flatten=.29)
    for d in [-.037,.037]:
        tube([V((p.x+.008*(p.x-.04),p.y+d,p.z*1.02)) for p in pts],.005,0xaa5232,
            'leather',n=5)
    for s in [-1,1]:
        n=V((.521,.758,.392*s)).normalized()
        p=V((.203,2.595,.136*s))
        R=Z.rotation_difference(n).to_matrix()
        disc(p-.022*n,n,.143,.087,0x54212b,'leather',30)
        disc(p+.016*n,n,.134,.051,gold,'brass',36)
        hoop(p+.042*n,.114,.009,0x3b1f2b,'tyre',axis=n,k=40)
        oval(p+.034*n,(.109,.109,.049),0x237584,'glass',orient=R,n=32,k=18)
        hoop(p+.042*n,.126,.007,gilt,'brass',axis=n,k=40)
        for j in range(8):
            t=TAU*(j+.5)/8
            bead(p+R@V((.132*cos(t),.132*sin(t),.016)),.0072,gilt,'brass',n=7)
        disc((.094,2.522,.268*s),Z,.046,.047,gold,'brass',18)
        disc((.094,2.522,.294*s),Z,.029,.012,0x7f3d2d,'leather',16)
        bead((.094,2.522,.304*s),.012,gilt,'brass')
        for j in [-1,1]:
            rod((-.042+j*.021,2.434,.269*s),(-.063+j*.021,2.538,.25*s),
                .006,gold,'brass',7)
        rod((-.059,2.433,.269*s),(-.019,2.442,.269*s),.006,gilt,'brass',7)
        rod((-.084,2.536,.25*s),(-.039,2.544,.25*s),.006,gilt,'brass',7)
    tube([(.257,2.574,-.064),(.306,2.621,0),(.257,2.574,.064)],.017,gold,'brass',steps=5)


def scarf():
    section('Pip • silk cravat','chest')
    def loop(y,rx,rz,r,angle,dye):
        pts=[]
        for i in range(52):
            t=TAU*i/52
            pts.append(V((-.024+rx*cos(t),y+angle*sin(t)+.016*sin(2*t+.33),rz*sin(t))))
        tube(pts,r,dye,'velvet',n=12,wide=Y,flatten=.74,loop=True)
    loop(1.828,.254,.228,.072,.034,scarlet)
    loop(1.903,.228,.215,.067,-.039,poppy)
    loop(1.878,.26,.24,.043,.036,0xf23223)
    loop(1.878,.291,.271,.006,.036,0xff9b44)
    oval((-.27,1.914,.089),(.114,.098,.112),poppy,'velvet',-.37)
    # Two independently skinned silk streamers, with woven double selvedges.
    for j in range(2):
        length=(1.46,1.144)[j]
        section('Pip • scarf '+str(j))
        def skin(p,u,v):
            t=clamp(u)*10
            a=min(9,int(t))
            return ('silk%d_%02d'%(j,a),'silk%d_%02d'%(j,a+1),t-a)
        def sample(u,v,r):
            l=length*u
            y=1.926+.14*(1-exp(-4*u))+.069*sin(6.4*u+.56*j)*u
            y+=u*(.04 if j==0 else -.104)
            z=.088+(.087 if j==0 else -.123)*u+.072*sin(4*u+.64*j)
            a=.413*sin(3.7*u+1.54*j)
            radius=(.082 if j==0 else .059)*(.81+.28*sin(u*2.41))
            w=v*radius
            h=r+.006*sin(pi*v+.71*u)
            return V((-.291-l+.092*(1-abs(v))*u**12,y+w*cos(a)-h*sin(a),z+w*sin(a)+h*cos(a)))
        rings=[]
        for i in range(51):
            u=i/50
            rings.append([(sample(u,cos(TAU*j/14),.0071*sin(TAU*j/14)),u,j/14) for j in range(14)])
        sweep(rings,lambda p,u,v:scarlet if j else tint(poppy,0xff4a2b,.41*u),
              'silk',skin)
        for v in [-.89,.89]:
            tube([sample(i/50,v,0) for i in range(51)],.0049,0xffb050,'thread',n=6,bone=skin)
        for u in [.856,.88,.952]:
            for sign in [-1,1]:
                tube([sample(u,i/10-1,.007*sign) for i in range(21)],.0051,
                    0xffdc90 if u!=.88 else 0xffac52,'thread',n=5,
                    bone=lambda p,t,v:skin(p,u,v))

def arms():
    # Elliptical set of coverts draped over an unbroken section from rump to
    # carpal joint. Each blade has a buried root, camber and a rounded tip.
    wing=[
        (-1.164,1.737,.127,.009,.009),
        (-1.054,1.679,.146,.074,.041),
        (-.876,1.60,.193,.126,.081),
        (-.681,1.566,.246,.174,.122),
        (-.46,1.558,.296,.214,.153),
        (-.233,1.558,.317,.227,.16),
        (-.039,1.544,.336,.186,.136),
        (.12,1.471,.361,.127,.089),
        (.276,1.383,.381,.102,.064),
        (.422,1.321,.353,.084,.071),
        (.569,1.276,.315,.058,.063),
        (.665,1.25,.302,.031,.054),
        (.704,1.261,.301,.018,.018)]
    for s,side in [(-1,'L'),(1,'R')]:
        joint='wrist'+side
        def fold(p,u,v):
            if p.x<-.34:return ('chest','tail',smooth(-.34,-.93,p.x))
            if p.x<.198:return ('chest',joint,smooth(-.192,.198,p.x))
            return (joint,'root',smooth(.198,.658,p.x))
        def skin(u,t,offset=0):
            x,y,z,h,w=spline(wing,clamp(u/12))
            return V((x,y+cos(t)*(h+offset),s*(z+sin(t)*(w+offset))))
        def dye(p,u,v):
            return tint(tint(0x192943,pearl,smooth(-.842,-.79,p.x)),night,smooth(.359,.46,p.x))
        section('Pip • wing '+side,fold)
        rings=[]
        for i in range(61):
            rings.append([(skin(i/5,j*TAU/36),i/60,j/36) for j in range(36)])
        sweep(rings,dye,'down')
        def blade(begin,end,alpha,beta,width,z,dye):
            rings=[]
            for i in range(14):
                u=i/13
                t=mix(alpha,beta,u)+.093*sin(pi*u)
                r=width*(.031+.969*max(0,1-u**4)**.55)
                o=mix(-.026,z,smooth(0,.67,u))
                row=[]
                for j in range(12):
                    a=j*TAU/12;w=cos(a);v=sin(a)
                    h=o+r*(.042*v+.016*(1-w*w))
                    p=skin(mix(begin,end,u),t+w*r,h)
                    row.append((p,u,.5+.5*w))
                rings.append(row)
            sweep(rings,dye,'feather')
        for i in range(8):
            t=i/7
            blade(3.9+.2*t,.156+1.802*t,.29+2.57*t,.111+2.892*t,.32,.019,
                  tint(peacock,night,.3+.62*t))
        for i in range(8):
            t=i/7
            blade(5.821-.19*t,2.043+1.25*t,.08+2.74*t,.088+2.92*t,.364,.041,
                  tint(white,pearl,.7*t))
        for i in range(7):
            t=i/6
            blade(6.591,3.438+.957*t,.211+2.39*t,.33+2.47*t,.329,.044,tint(white,pearl,.54*t))
        for i in range(6):
            t=i/5
            blade(6.675,4.55+.787*t,.397+2.067*t,.40+2.051*t,.322,.039,white)
        for i in range(5):
            t=i/4
            blade(6.104,9.89-.505*t,.32+2.29*t,.013+2.87*t,.52,.02,tint(snow,pearl,t))
        # A row of black-tipped primaries curls around each brake hood.
        for j in range(6):
            t=j/5
            z=(.237+.142*t)*s
            feather([(.31,1.381-.044*t,.378*s),(.489,1.348-.039*t,s*(.253+.148*t)),
              (.65,1.297-.019*t,z),(.725,1.261-.022*t,z),(.717-.034*t,1.198,z)],
              .042-.006*t,lambda p,u,v:tint(0x435c77,night,smooth(.26,1,u)),Z,.61,fold,18,12)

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
        tube([hip-D*.153,hip-D*.09,hip,knee-D*.168,knee-D*.052,knee],lambda u:.083*sin(u*pi)+.061,
            lambda p,u,v:tint(snow,0xffc462,smooth(.63,.98,u)),'down',
            n=20,steps=3,wide=Z,flatten=1.164)
        for i in range(10):
            t=TAU*i/10
            e=D.cross(Z).normalized()*cos(t)+Z*sin(t)
            feather([hip+e*.081,hip+D*.212+e*.113,knee-D*(.052+.021*sin(t*3))+e*.068],
                .049,tint(white,cream,.8),D.cross(e),.4,'leg'+side,7,8)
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
            disc(knee.lerp(ankle,t),ankle-knee,.057,.049,gold,'brass',16)
            disc(knee.lerp(ankle,t),ankle-knee,.058,.029,0x007980,'paint',16)
def make():
    plumage()
    bill()
    eyes()
    goggles()
    arms()
    legs()
    scarf()
