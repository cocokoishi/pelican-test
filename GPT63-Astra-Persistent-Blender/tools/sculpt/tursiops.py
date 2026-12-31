"""Original bottlenose dolphin, posed by the breach rig in the browser."""
from studio import *

DARK=0x35414b
FOG=0x818c91
BONE=0xd6d4c8
UNDER=0xbfc8c9
INK=0x0e1014

# Stations along the long axis, crown, underside and half beam.
# A tall, narrow peduncle, a full chest, the domed melon then a sharp
# change of curvature just above the root of the rostrum.
FORM=[
    (-1.448,-.063,-.066,.001),(-1.414,-.037,-.093,.026),
    (-1.369,-.007,-.133,.06),(-1.326,.037,-.151,.057),
    (-1.21,.084,-.184,.064),(-1.074,.134,-.198,.091),
    (-.903,.183,-.217,.127),(-.683,.238,-.229,.173),
    (-.512,.296,-.244,.209),(-.314,.357,-.269,.243),
    (-.124,.418,-.296,.284),(.103,.459,-.307,.314),
    (.337,.465,-.308,.334),(.521,.461,-.294,.321),
    (.684,.448,-.26,.307),(.796,.435,-.248,.289),
    (.898,.407,-.237,.274),(.971,.39,-.221,.261),
    (1.064,.353,-.197,.234),(1.126,.323,-.181,.212),
    (1.192,.283,-.163,.183),(1.235,.246,-.146,.166),
    (1.277,.206,-.133,.147),(1.311,.156,-.128,.128),
    (1.335,.101,-.127,.117),(1.344,.073,-.126,.113),
    (1.367,.053,-.127,.11),(1.429,.041,-.129,.099),
    (1.511,.025,-.136,.091),(1.586,.009,-.139,.079),
    (1.624,-.005,-.135,.068),(1.647,-.023,-.128,.057),
    (1.659,-.048,-.122,.047),(1.666,-.078,-.116,.031),
    (1.672,-.091,-.101,.014),(1.674,-.097,-.098,.001)
]
JAW=[
    (.97,-.116),(1.041,-.071),(1.086,-.044),(1.161,-.031),
    (1.254,-.042),(1.339,-.061),(1.456,-.071),
    (1.588,-.071),(1.629,-.068),(1.649,-.064),(1.663,-.072)
]
sectionAt=profile(FORM)
lipAt=profile(JAW)
DORSAL=[
    # height, trailing and leading edge, half thickness
    (.282,-.453,.275,.105),(.371,-.396,.21,.096),
    (.443,-.347,.142,.082),(.49,-.29,.069,.061),
    (.554,-.243,.009,.047),(.637,-.226,-.057,.036),
    (.714,-.247,-.127,.024),(.76,-.282,-.19,.016),
    (.789,-.314,-.242,.011),(.797,-.32,-.298,.006),
    (.793,-.319,-.316,.001)
]
TAIL=[
    # span, back, leading edge, vertical midpoint and half thickness
    (.0,-1.529,-1.285,-.074,.026),
    (.047,-1.604,-1.219,-.065,.048),
    (.127,-1.599,-1.195,-.052,.055),
    (.221,-1.594,-1.238,-.056,.046),
    (.355,-1.623,-1.335,-.063,.041),
    (.482,-1.694,-1.48,-.074,.031),
    (.57,-1.739,-1.598,-.093,.021),
    (.628,-1.762,-1.699,-.124,.013),
    (.646,-1.761,-1.742,-.137,.006),
    (.648,-1.757,-1.753,-.145,.002)
]
FIN=[
    # span, trailing edge, leading edge, height, depth
    (.159,.412,.783,-.083,.066),
    (.227,.408,.782,-.092,.082),
    (.288,.391,.73,-.124,.081),
    (.349,.376,.656,-.161,.061),
    (.428,.327,.561,-.218,.049),
    (.524,.239,.447,-.282,.042),
    (.597,.136,.324,-.324,.036),
    (.647,.052,.202,-.344,.031),
    (.678,.002,.091,-.346,.021),
    (.688,-.009,.029,-.344,.014),
    (.689,-.002,.001,-.343,.002)
]

def spine(p,u,v):
    a=clamp((.158-p.x)/.11,0,14)
    k=min(13,int(a))
    return ('root' if not k else 'lumbar'+str(k),'lumbar'+str(k+1),a-k)

def sq(q):return q*q

def station(x):
    top,bottom,width=sectionAt(x)
    mid,depth=(top+bottom)*.5,(top-bottom)*.5
    lip=acos(clamp((lipAt(x)[0]-mid)/depth,-.998,.998))
    corner=smooth(1.022,1.136,x)*smooth(1.665,1.643,x)
    beak=smooth(1.207,1.412,x)
    tail=smooth(-.319,-1.193,x)
    def vertex(angle):
        p=abs(angle)
        c,s=cos(angle),sin(angle)
        centered=mid+c*depth
        z=width*s
        # The flanks pinch inward where they meet the belly and the
        # sides of the beak. A soft ridge runs over the tail stock.
        z*=1-.138*tail*abs(c)**4-.176*beak*max(0,c)**1.17
        q=V((x,centered,z))
        n=V((0,c/depth,s/width)).normalized()
        bump=.019*tail*abs(c)**17
        bump+=.031*exp(-sq((x-.568)/.231)-sq((p-2.056)/.258))
        bump+=.037*exp(-sq((x+.12)/.271)-sq(p/.22))
        bump+=.019*exp(-sq((x+.055)/.26)-sq(p/.484))
        # Eyelids and the shadowed crease of the mouth.
        eye=sq((x-.998)/.059)+sq((centered-.004)/.042)
        orbit=exp(-eye)
        brow=exp(-sq((x-.994)/.077)-sq((centered-.044)/.0174))
        bump+=.0061*brow-.011*orbit+.0043*exp(-sq((eye-1.18)/.628))
        d=(p-lip)*depth
        fold=corner*exp(-sq(d/.0092))
        bump-=.0137*fold
        bump+=corner*(.0042*exp(-sq((d-.0163)/.011))+.0054*exp(-sq((d+.017)/.016)))
        groove=.009*exp(-sq((x-1.324)/.062)-sq((p-1.159)/.177))
        bump-=groove
        bump+=.021*beak*exp(-sq((p-1.994)/.537))*smooth(1.672,1.611,x)
        # A shallow raised lip around the crescent-shaped breathing slit.
        blow=sq((x-.882-.011*cos(57*z))/.042)+sq(z/.060)
        if c>.8:
            bump+=.0083*exp(-sq((blow-1.)/.643))-.015*exp(-1.82*blow)
        shade=clamp(.691*orbit+.913*fold+.26*brow+21*groove)
        q+=bump*n
        return q,shade,p/pi
    return vertex,lip

def skin(p,u,v):
    x=p.x
    ventral=.696-.033*smooth(-.614,.241,x)+.069*smooth(.618,.929,x)
    ventral-=.172*smooth(.98,1.41,x)
    silver=smooth(.112,.548,v)*(.821-.256*smooth(-.17,-1.326,x))
    silver*=1.-.191*smooth(.631,1.26,x)
    color=tint(DARK,FOG,silver)
    color=tint(color,UNDER,smooth(ventral-.142,ventral+.101,v))
    lower=lipAt(x)[0]-p.y
    nose=smooth(1.127,1.563,x)
    color=tint(color,0x968d84,nose*.491)
    color=tint(color,BONE,nose*smooth(-.004,.007,lower))
    return tint(color,INK,u)

def body():
    section('01 • melon and fusiform torso',spine)
    rows=[]
    def add_row(x):
        ring,_=station(x)
        rows.append([ring(pi*j/69) for j in range(-69,69)])
    for a,b in zip(FORM,FORM[1:]):
        n=4 if a[0]<.5 else 6
        for j in range(n):add_row(mix(a[0],b[0],j/n))
    add_row(FORM[-1][0])
    sweep(rows,skin,'skin')

def face():
    section('02 • rostrum and jaws','root')
    for side in [-1,1]:
        controls=[]
        for i in range(59):
            x=mix(1.05,1.657,i/58)
            get,a=station(x)
            p=get(side*a)[0]
            p.z+=side*(.00974*smooth(1.022,1.136,x)*smooth(1.665,1.643,x)-.00041)
            controls.append(p)
        tube(controls,lambda u:.00056+.0031*sin(pi*u)**.44,0x282727,'lid',n=8)
    section('03 • eyes and palpebral folds','root')
    for side in [-1,1]:
        x=.998
        top,low,w=sectionAt(x)
        p=station(x)[0](side*acos((.008-top-low)/(top-low)))[0]
        n=V((.242,-.143,.956*side)).normalized()
        y=V((.075,.992,.127*side)).normalized()
        right=side*y.cross(n).normalized()
        y=(side*n.cross(right)).normalized()
        R=Matrix((right,y,side*n)).transposed()
        center=p-n*.001
        oval(center,(.039,.0215,.0164),0x1f2327,'lid',orient=R,n=28,k=12)
        oval(center+right*.001+n*.005,(.029,.0191,.0186),0x4c3325,'iris',orient=R,n=28,k=16)
        oval(center+.017*n,(.019,.0154,.0086),0x080f14,'eye',orient=R,n=25,k=15)
        for k in range(3):
            points=[]
            for i in range(25):
                t=i/24
                a=(2*t-1)
                s=-1 if k==1 else 1
                u=(.04 if k else .034)*a
                h=(.0179+k*.0061)*s*max(0,1.-a*a)**.661
                points.append(center+right*u+y*h+n*(.011-.0039*k))
            color=0x4f5255 if k==2 else 0x292e32
            tube(points,lambda u:.0013+.0032*sin(pi*u),color,'lid',n=8)
    section('04 • blowhole','root')
    pts=[]
    for j in range(26):
        t=j/25
        z=.049*(2*t-1)
        x=.885-.009*cos(57*z)
        get,a=station(x)
        p=get(z/sectionAt(x)[2])[0]
        pts.append(p)
    tube(pts,lambda t:.0037+.0071*sin(pi*t),0x0e1013,'lid',wide=X,n=11,flatten=.393)

def wing(side=0,tail=False):
    if not side:
        section('05 • dorsal fin',spine)
        data=DORSAL
        material='dorsal'
    elif tail:
        section('06 • caudal fin '+str(side),'fluke')
        data=TAIL
        material='fluke'
    else:
        def arm(p,u,v):
            name='pectoral'+str(side)
            return ('root',name,smooth(.196,.314,side*p.z))
        section('07 • flipper '+str(side),arm)
        data=FIN
        material='fin'
    rings=[]
    n=52 if side else 58
    for i in range(n+1):
        u=i/n
        values=spline(data,u)
        if side:
            z,back,front,h,d=values
        else:
            h,back,front,d=values
        row=[]
        for j in range(32):
            theta=TAU*j/32
            v=.5+.5*cos(theta)
            thick=d*(.204+1.179*v**.597)*sin(theta)
            x=mix(back,front,v)
            if side:
                y=h+d*.124*sin(v*pi)+thick-(.241*(1-v)*d if not tail else 0)
                p=V((x,y,z*side))
            else:
                p=V((x,h,thick))
            row.append((p,u,v))
        rings.append(row)
    def tone(p,u,v):
        if material=='fin':
            return tint(0x78868a,0x34434a,smooth(.0,.784,u))
        return tint(DARK,0x27353c,u*.48)
    sweep(rings,tone,material)

def make():
    MATS[:]=['skin','dorsal','fluke','fin','lid','iris','eye']
    body()
    face()
    wing()
    for s in [-1,1]:
        wing(s,True)
        wing(s,False)
