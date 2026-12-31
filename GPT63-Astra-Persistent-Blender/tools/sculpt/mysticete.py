"""Megaptera. Sectioned body, pleated throat, paired hydrofoils, and a fluked peduncle.
Dimensions here are studio units. A fully stretched animal is about 3 units long.
The shader adds individual white markings and the fine texture of the skin.
"""
from random import Random
from bisect import bisect_right
from studio import *

# x / vertical centre / depth / half breadth. C1 interpolation in the forward
# coordinate lets us construct the cheek folds and lips right on the same skin.
SPANS=[
    (-1.215,-.038,.021,.022),(-1.167,-.023,.051,.038),
    (-1.091,-.005,.067,.049),(-1.003,.011,.083,.058),
    (-.872,.029,.109,.076),(-.702,.04,.145,.109),
    (-.515,.035,.197,.154),(-.396,.023,.231,.185),
    (-.281,.015,.253,.202),(-.144,.009,.267,.216),
    (.042,.003,.281,.23),(.235,-.006,.288,.242),
    (.412,-.004,.275,.25),(.563,.002,.251,.249),
    (.68,.017,.231,.244),(.769,.028,.218,.238),
    (.823,.039,.205,.231),(.893,.049,.188,.223),
    (1.029,.063,.157,.203),(1.137,.073,.134,.18),
    (1.26,.082,.104,.146),(1.359,.085,.082,.106),
    (1.403,.083,.063,.077),(1.431,.081,.048,.051),
    (1.446,.078,.03,.027),(1.451,.077,.007,.007)
]
LIPS=[(.776,.056),(.813,.076),(.871,.132),(.92,.143),
      (1.013,.146),(1.156,.139),(1.274,.129),(1.38,.113),(1.435,.102),(1.451,.08)]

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

span=profile(SPANS)
mouth=profile(LIPS)
rng=Random(807)
INK=0x303a43
SLATE=0x46545c
DUSK=0x263039
WHITE=0xe2e1d5

def bones(p,u,v):
    j=clamp((.24-p.x)*10,0,14)
    b=min(13,int(j))
    return ('root' if b==0 else 'back'+str(b),'back'+str(b+1),j-b)
def lumps():
    # A row down the rostrum and two rows along either side of the jaw.
    beads=[]
    for i in range(8):
        x=.928+.063*i+rng.uniform(-.009,.009)
        beads.append((x,rng.uniform(-.05,.05),rng.uniform(.011,.0165)))
    for side in [-1,1]:
        for i in range(11):
            x=.916+.046*i+rng.uniform(-.009,.012)
            a=acos(clamp((mouth(x)[0]-span(x)[0])/span(x)[1],-.98,.98))
            beads.append((x,side*(a-rng.uniform(.074,.226)),rng.uniform(.01,.018)))
        for i in range(11):
            x=.943+.047*i+rng.uniform(-.017,.01)
            a=acos(clamp((mouth(x)[0]-span(x)[0])/span(x)[1],-.98,.98))
            beads.append((x,side*(a+rng.uniform(.127,.46)),rng.uniform(.0055,.014)))
        for i in range(13):
            x=1.21+.19*rng.random()
            beads.append((x,side*rng.uniform(1.34,2.47),rng.uniform(.008,.02)))
    return beads
beads=lumps()

def ring(x):
    y,depth,width=span(x)
    head=smooth(.635,1,x)*smooth(1.47,1.42,x)
    jaw=smooth(.775,.838,x)*smooth(1.453,1.406,x)
    pleats=smooth(-.287,.193,x)*smooth(1.441,1.3,x)
    cord=smooth(-.38,-1,x)
    brow=exp(-((x-.786)/.054)**2)
    pocks=[((x-x0)/r,t,r) for x0,t,r in beads if abs(x0-x)<r*2.5]
    def vertex(theta):
        h=abs(theta)
        c=cos(theta)
        s=sin(theta)
        # Squared cross-section of the rostrum. The slightly projecting lower
        # jaw softens into a round whale's chin at the tip.
        rn=1-head*.47*(1-c**2)*max(c,0)**.75
        narrow=depth*rn
        q=V((x,y+narrow*c,width*s))
        n=V((0,c/depth,s/width)).normalized()
        # Paired keels sweeping up the peduncle, ridge along the crown.
        bump=cord*.014*abs(c)**20+.008*head*exp(-(s/.215)**2)*smooth(.46,1,c)
        if theta*theta<1.8:
            bump+=.014*brow*exp(-(theta/.41)**2)
        a=clamp((mouth(x)[0]-y)/depth,-.995,.995)
        # Flattening changes the correspondence between angle and height.
        if a>0:
            for _ in range(3):
                a=clamp((mouth(x)[0]-y)/(depth*(1-head*.47*(1-a*a)*a**.75)),0,.995)
        d=h-acos(a)
        cheek=exp(-((d-.17)/.208)**2)
        if x>.775:
            bump+=jaw*(.012*cheek-.014*exp(-(d/.053)**2)-.005*exp(-((d+.18)/.16)**2))
        # Long ventral grooves. Each has a slightly rounded shoulder and a
        # deep narrow incision. The cheek ones start behind the eye.
        groove=0
        if pleats and h>1.372:
            offset=smooth(.6,1.15,x)*.237
            coord=14.5*(pi-h)/(1.479+offset)
            edge=smooth(14.46,13.59,coord)*smooth(1.15+.29*(1-abs(s)),.619,x) if coord>12 else smooth(14.46,13.59,coord)
            edge*=smooth(1.46+.07*min(1,coord*.17),1.205,x)
            edge*=1-smooth(9.1,12.77,coord)*smooth(.85,1.15,x)*.62
            phase=coord+.062*sin(1.3*coord+4*x)*smooth(0,1,coord)
            line=.5+.5*cos(TAU*phase)
            groove=pleats*edge
            bump+=groove*(.0025-.0037*line-.005*line**4)
            groove*=line**3
        # Socket and the muscular ridge continuing behind it.
        if .60<x<.89:
            q0=(x-.751)/.047
            q1=(q.y-.048)/.021
            dst=sqrt(q0*q0+(q1-.27*q0)**2)
            bump+=.008*exp(-((dst-1.1)/.45)**2)-.012*exp(-(dst/.732)**2)
        # Integrate the head tubercles into the skin, instead of placing
        # separate spheres along the mandible.
        for dx,a,r in pocks:
            r2=(dx*dx+((theta-a)*width/r)**2)
            if r2<6.25:
                bump+=r*(.46*exp(-r2*.59)+.51*exp(-r2*2.4))
        q+=n*bump
        # Preserve the incision when mesh decimation softens its normals.
        stain=clamp(jaw*(exp(-(d/.079)**2)*.88+.07*cheek)+groove*.29)
        # v is a mirrored angle for patterning the belly without a UV seam.
        return q,stain,h/pi
    return vertex

def body():
    section('01  •  ventral pleats',bones)
    # Keep the last few near the tip very close together.
    rows=[]
    for i in range(171):
        x=spline(SPANS,i/170)[0]
        get=ring(x)
        rows.append([get(j*pi/168) for j in range(-168,168)])
    def skin(p,u,v):
        base=tint(INK,SLATE,v*.7+.14)
        return tint(base,0x0a0e11,u)
    sweep(rows,skin,'body')

def seam(x,side,d=0):
    cy,ry,rz=span(x)
    a=clamp((mouth(x)[0]-cy)/ry,-.995,.995)
    head=smooth(.635,1,x)*smooth(1.47,1.42,x)
    if a>0:
        for i in range(3):
            a=clamp((mouth(x)[0]-cy)/(ry*(1-head*.47*(1-a*a)*a**.75)),0,.995)
    theta=acos(a)
    n=V((0,cos(theta),side*sin(theta))).normalized()
    p=ring(x)((theta+d)*side)[0]
    return p,n
def face():
    section('02  •  folded lips','root')
    for side in [-1,1]:
        # Smoothly tapering pleat running backwards from the corner.
        for layer in range(3):
            start=.73-.048*layer
            pts=[]
            for i in range(32):
                x=mix(start,.956+.034*layer,i/31)
                a=smooth(.92,start,x)
                delta=(.086+layer*.079)+.068*sin(pi*i/31)+a*.092
                p,n=seam(x,side,delta)
                pts.append(p-.0037*n)
            tube(pts,lambda u: (.0004+(.0067-layer*.00088)*sin(u*pi)**.6),0x384044,'lip',n=9)
        pts=[]
        for i in range(96):
            x=mix(.779,1.448,i/95)
            p,n=seam(x,side)
            pts.append(p+n*.001)
        tube(pts,lambda u:.002+.0034*sin(pi*u)**.6,0x15161b,'lip',n=9)
        # Hooded, tiny eye in a dark muscular socket.
        y=.048
        cy,ry,rz=span(.751)
        p=ring(.751)(side*acos((y-cy)/ry))[0]
        p.z+=side*.0035
        oval(p,(.026,.013,.0105),0x0d171a,'lip',tilt=.121,n=22,k=10)
        p.z+=side*.006
        oval(p,(.0123,.0097,.01),0x4e4130,'eye',n=24,k=10)
        oval(p+side*.008*Z,(.0081,.0061,.003),0x0c1117,'eye',n=16,k=8)
        # Two pinched blowholes. The rim belongs to the same curled fold
        # on either side of the central crest.
        for lip in [False,True]:
            pts=[]
            for j in range(18):
                x=mix(.741,.826,j/17)
                angle=.085+.062*cos(j*pi/17)
                p=ring(x)(side*(angle+(.045 if lip else .0)))[0]
                pts.append(p+Y*(.001 if lip else .0018))
            tube(pts,lambda f:(.0094 if lip else .0062)*(.11+.89*sin(f*pi)**.77),
                 0x41494c if lip else 0x0b1115,'lip',n=12,wide=Z,flatten=.68)
    # Hooked, low dorsal fin.
    section('03  •  falcate dorsal',bones)
    loft('y',[(.144,-.423,0,.154,.077),(.21,-.427,0,.163,.07),
              (.252,-.426,0,.114,.041),(.279,-.446,0,.069,.027),
              (.3,-.475,0,.043,.019),(.32,-.503,0,.032,.012),
              (.334,-.528,0,.023,.006),(.34,-.54,0,.005,.002)],INK,'dorsal',n=38,steps=4)

# Each row describes one hydrofoil section: span, trailing x, leading x,
# rise of trailing and leading edges, thickness.
FLUKE=[
  (-.014,-1.283,-1.037,-.049,-.018,.043),(.007,-1.3,-1.039,-.055,-.016,.044),
  (.026,-1.388,-1.041,-.041,-.012,.045),(.065,-1.396,-1.053,-.033,-.008,.042),
  (.127,-1.391,-1.089,-.022,.002,.036),(.214,-1.386,-1.124,-.011,.018,.029),
  (.302,-1.403,-1.176,-.008,.034,.023),(.374,-1.431,-1.238,.004,.051,.017),
  (.433,-1.472,-1.319,.031,.075,.014),(.473,-1.512,-1.397,.073,.098,.01),
  (.502,-1.544,-1.49,.111,.127,.006),(.508,-1.552,-1.548,.135,.135,.001)
]
FLIPPER=[
  (.18,.365,.623,-.061,-.079,.057),(.241,.375,.604,-.077,-.099,.046),
  (.307,.346,.583,-.094,-.119,.04),(.438,.252,.513,-.143,-.156,.031),
  (.556,.179,.454,-.177,-.192,.028),(.654,.119,.369,-.207,-.204,.024),
  (.733,.075,.273,-.231,-.209,.02),(.794,.021,.216,-.251,-.205,.017),
  (.86,-.043,.171,-.263,-.186,.016),(.932,-.104,.098,-.271,-.172,.015),
  (.998,-.148,-.004,-.264,-.182,.013),(1.024,-.15,-.069,-.244,-.196,.009),
  (1.036,-.113,-.107,-.213,-.211,.003)
]
def flipper_bone(side):
    def b(p,u,v):
        k=clamp((p.z*side-.207)*6,0,5)
        j=min(4,int(k))
        return ('fan%d.%d'%(side,j),'fan%d.%d'%(side,j+1),k-j)
    return b

def foil(side,tail):
    profile=FLUKE if tail else FLIPPER
    section(('04  •  paired flukes' if tail else '05  •  pectoral blades')+str(side),
            'fluke' if tail else flipper_bone(side))
    rows=[]
    for i in range(145):
        u=i/144
        z,back,lead,low,high,t=spline(profile,u)
        if tail:
            back+=smooth(.027,.09,z)*smooth(.51,.446,z)*(.009*(.5+.5*cos(z*223+1.12*sin(z*54)))**1.7
                  +.0025*sin(z*460))
            back+=.014*exp(-((z-.283)/.009)**2) if side>0 else .022*exp(-((z-.343)/.008)**2)
        else:
            for s,r in [(.342,.025),(.444,.016),(.532,.032),(.62,.026),(.691,.022),
                        (.742,.012),(.793,.021),(.858,.016),(.914,.011),(.969,.008)]:
                f=r*exp(-((z-s)/(.017+r*.44))**2)
                lead+=f
                t+=f*.17
                high-=f*.54
            back+=.0038*sin(92*z+.65*sin(40*z))
        ring=[]
        for j in range(42):
            angle=j*TAU/42
            v=.5+.5*cos(angle)
            # Cambered foil, blunt leading edge and knife-like trailing edge.
            y=mix(low,high,v)+t*(sin(angle)*(.17+1.17*v**.57)+.14*sin(v*pi))
            p=V((mix(back,lead,v),y,z*side))
            ring.append((p,u,v))
        rows.append(ring)
    sweep(rows,INK,'fluke' if tail else 'flipper')

def coronula(center,axis,r):
    # Truncated, fluted acorn shells with a darker operculum. The plates
    # share a single mesh and are simplified away from the near view.
    n=axis.normalized()
    d=perp(n);e=n.cross(d)
    phase=rng.uniform(-pi,pi)
    rings=[]
    for i,(y,w) in enumerate([(-.37,.76),(.19,1),(.76,.81),(.952,.467),(.72,.27)]):
        ring=[]
        for j in range(12):
            a=phase+TAU*j/12
            h=d*cos(a)+e*sin(a)
            p=center+r*(n*(y+.065*cos(a*4)) +h*w*(1-.171*(j%2)))
            ring.append((p,i*.25,(j%2)))
        rings.append(ring)
    def shell(p,u,v):
        return tint(0x79654e,tint(0xe9d0a1,0x876c58,v*.74),sin(u*pi)**.53)
    sweep(rings,shell,'barnacle')

def colony():
    for side in [-1,1]:
        section('06  •  head colonies.%d'%side,'root')
        patches=[(1.246,1.971,9),(1.31,2.518,10),(1.402,1.845,13),
                 (1.38,2.59,15),(1.417,2.92,6),(1.001,.82,3),(1.161,1.34,4)]
        for x,angle,count in patches:
            for i in range(count):
                xx=min(1.439,x+rng.gauss(0,.021))
                theta=side*(angle+rng.gauss(0,.213))
                f=ring(xx)
                p=f(theta)[0]
                dt=f(theta+.006)[0]-f(theta-.006)[0]
                dx=ring(xx+.001)(theta)[0]-ring(xx-.001)(theta)[0]
                n=dt.cross(dx).normalized()
                coronula(p,n,rng.uniform(.0023,.009))
        section('07  •  blade colonies.%d'%side,flipper_bone(side))
        for i in range(23):
            u=clamp(rng.gauss(.842,.083),.51,.975)
            z,back,lead,low,high,t=spline(FLIPPER,u)
            v=rng.uniform(.22,.9)
            h=mix(low,high,v)+t*(sqrt(1-(2*v-1)**2)*(.17+1.17*v**.57)+.14*sin(v*pi))
            p=V((mix(back,lead,v),h,z*side))
            coronula(p,Y,rng.uniform(.0027,.0069))

def make():
    MATS[:]=['body','dorsal','fluke','flipper','lip','barnacle','eye']
    body()
    face()
    for side in [-1,1]:
        foil(side,True)
        foil(side,False)
    colony()
