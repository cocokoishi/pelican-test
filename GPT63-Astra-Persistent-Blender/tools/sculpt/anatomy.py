"""Section curves for the head, folded neck and rhamphotheca.

Stations are measured in the same millimetre grid used to register the
keratin and skin material. The mesh itself is round, with separate lateral
rami, a curved horn nail, underside, seam, soft sac and mobile mandible.
"""
from studio import *
from random import Random
from pathlib import Path
import json

SKULL=json.loads((Path(__file__).resolve().parents[2]/'src/actor/cranium.json').read_text())
HEAD_SCALE=SKULL['scale']
def seat_orbit():
    # The optical axis stays on the same horizon. The underlying colour
    # grid never changes scale, the shader evaluates its inverse.
    x,y,z=SKULL['pivot']
    pivot=V((x,-z,y))
    for group in ['neck and crown','nuchal plumes','culmen and nail','tomia','gular membrane','orbital mantle']:
        points=PARTS['Pip • '+group][0]
        for i,point in enumerate(points):
            a=V(point)
            f=smooth(1.918,2.267,a.z) if group=='neck and crown' else 1
            points[i]=tuple(a.lerp(pivot,(1-HEAD_SCALE)*f))


def site(x,y,z=0):return V((x*.001-.3305,2.727-y*.001,z*.001))
def sign_power(x,power):return (-1 if x<0 else 1)*abs(x)**power

def head(neck_rig):
    # Height in reference plane, upper and lower outlines along the
    # bird's forward axis, transverse radius. Elongated skull over a cheek
    # that folds into the throat. The back of the neck bends towards the keel.
    outline=[
        (774,402,728,152),(734,351,689,143),(685,292,619,132),
        (633,243,563,131),(586,192,494,127),(531,158,424,123),
        (491,137,387,120),(453,130,361,118),(416,131,356,119),
        (396,136,371,129),(381,141,397,139),
        (366,144,437,147),(343,143,503,152),(314,145,545,161),
        (286,147,605,174),(255,151,670,187),(214,146,697,198),
        (194,151,705,198),(171,166,698,195.1),(151,172,676,191),
        (126,193,651,182),(104,218,632,163),(85,252,610,145),
        (67,294,581,121),(54,338,555,86),(43,376,522,64),
        (37,410,480,39),(34,441,446,3)]
    # One continuous skin from the rounded sternum to the crown.
    # A long taper at the scapula lets the two folded wings overlap.
    keel=[
      (1.098,-.268,-.259,.019),(1.11,-.412,-.099,.119),
      (1.141,-.586,.042,.196),(1.179,-.713,.136,.242),
      (1.223,-.832,.209,.286),(1.281,-.947,.288,.327),
      (1.347,-1.02,.349,.361),(1.443,-1.062,.408,.382),
      (1.552,-1.00,.446,.396),(1.633,-.901,.461,.376),
      (1.706,-.798,.463,.349),(1.77,-.64,.457,.309),
      (1.828,-.457,.447,.266),(1.867,-.272,.439,.226),
      (1.892,-.106,.433,.196),(1.913,-.009,.427,.174),
      (1.932,.052,.418,.161)]
    rows=[(y,(x0+x1)*.5,0,(x1-x0)*.5,w) for y,x0,x1,w in keel]
    rows.extend((site(0,y).y,site((x0+x1)/2,0).x,0,(x1-x0)*.0005,rz*.001)
                for y,x0,x1,rz in outline)
    def jaw(p,u,v):
        x,y,z=p
        s=-1 if z<0 else 1
        def bulge(dx,dy,rx,ry):
            return exp(-((x-dx)/rx)**2-((y-dy)/ry)**2)
        # Bone behind the nares and the soft cheek must flow around
        # the opening of the bill. Small ledge shields the top of the eye.
        bow=.0083*bulge(.221,2.604,.076,.029)-.0069*bulge(.222,2.552,.041,.03)
        bow+=.017*bulge(.169,2.448,.085,.07)-.0081*bulge(.309,2.443,.047,.048)
        press=.026*bulge(.301,2.528,.044,.068)
        p.z+=s*bow*smooth(.011,.117,abs(z))
        p.x+=press
        p.z*=1.-.638*(1.-smooth(-1.12,-.316,x))*smooth(1.874,1.67,y)
        # The thorax is fullest just above the upper leg and narrows at
        # the keel. Each side has its own shallow axillary depression.
        axilla=bulge(.036,1.584,.231,.201)*smooth(.209,.373,abs(z))
        p.z-=s*.021*axilla
        p.x+=.012*bulge(.423,1.588,.163,.224)*exp(-(z/.1)**2)
        return p
    section('Pip • neck and crown',neck_rig)
    loft('y',rows,lambda p,u,v:tint(0xe5dacf,0xfff9f1,.31+.591*smooth(1.115,1.77,p.y)+.078*sin(TAU*v+u*8)),
         'down',n=96,steps=4,warp=jaw)
    # Soft, separated occipital wisps that follow the nape. Most of the
    # fine upper silhouette is groomed at run time.
    section('Pip • nuchal plumes','crest')
    rng=Random(66197)
    for j in range(139):
        a=rng.uniform(-1.32,1.32)
        h=rng.uniform(0,1)
        x=333+rng.gauss(0,26)
        y=201-123*cos(a)+h*53
        z=153*sin(a)
        f=rng.random()
        l=103+82*f
        d=53+112*h+57*abs(sin(a))+rng.gauss(0,33)
        height=11+23*rng.random()
        spread=rng.gauss(0,16)
        freq=rng.uniform(4,8)
        def plume(t):
            return site(x-l*(1.-(1.-t)**1.31),y-height*sin(pi*t)+d*(t**2.55)+5*sin(freq*t+j)*t,
                        z*(1.+.181*sin(pi*t))+spread*t)
        feather([plume(k/10) for k in range(11)],rng.uniform(.0011,.00354),
                tint(0xe1caba,0xfff8f2,rng.uniform(.31,1.)),V((0,sin(a+.17),cos(a+.17))),
                .122,'crest',k=15,n=6,ridge=.075)

# Root to tip. The narrow keratin ridge breaks the light above both
# lateral furrows. The bare membrane is gathered towards the corners.
stations=[
    # x, dorsal surface, gape line, lower rim, underside, culmen radius, ramus offset, pouch radius
    (354,270,297,325,392,18,51,47),
    (405,250,274,318,488,36,83,93),
    (464,232,260,311,460,61,123,124),
    (516,224,252,306,453,89,143,143),
    (554,223,248,305,451,106,154,148),
    (584,217,244,308,450,125,161,149),
    (621,205,242,312,451,134,164,146),
    (663,183,244,316,451,134,150,141),
    (711,175,248,320,452,132,139,133),
    (740,185,251,322,454,122,128,127),
    (793,204,257,324,460,110,114,113),
    (860,224,265,329,466,103,106,104),
    (932,243,276,339,475,98,99,97),
    (1020,265,292,349,481,91,91,88),
    (1090,283,306,360,485,83,82,81),
    (1180,306,327,375,489,78,76,74),
    (1260,325,345,392,491,72,71,69),
    (1340,346,367,411,494,69,68,65),
    (1420,369,390,433,499,64,63,61),
    (1500,394,415,454,503,58,57,56),
    (1580,421,446,478,506,52,50,46),
    (1620,434,463,491,507,48,44,39),
    (1660,448,481,502,508,39,34,31),
    (1680,455,490,508,510,32,26,20),
    (1693,463,501,514,514,26,13,11),
    (1708,475,510,519,519,12,2,1)]
section_at=profile(stations)

def bill():
    section('Pip • culmen and nail','head')
    palette=ramp((0,0x918780),(.165,0x89929d),(.364,0xd6c4b2),
                 (.702,0xe9c7a7),(.922,0xd78967),(1.,0xb44732))
    def upper(x,a):
        top,edge,_,_,r,_,_=section_at(x)
        c=cos(a);z=sin(a)
        # Broad, low arched culmen with a nearly flat ventral surface.
        t=max(.0,c)**1.18
        height=edge-(edge-top)*t if c>0 else edge-3.8*c
        taper=smooth(629,726,x)*smooth(1683,1541,x)
        height+=taper*(2.3*exp(-((abs(z)-.36)/.194)**2)-3.16*exp(-((z/.126)**2)))
        return site(x,height,r*z)
    rings=[]
    for i in range(151):
        u=i/150;x=mix(502,1708,u)
        rings.append([(upper(x,TAU*j/90),u,j/90) for j in range(90)])
    sweep(rings,lambda p,u,v:palette(u),'beak')
    for s in [-1,1]:
        tube([upper(mix(668,1645,j/88),.352*s)+Y*.00074 for j in range(89)],
             lambda u:.00025+.00194*sin(pi*u),0xe3b99a,'horn',n=7,wide=Z,flatten=.647)
        tube([upper(mix(579,1690,j/106),1.57*s)-Y*.0006 for j in range(107)],
             lambda u:.00024+.00298*sin(pi*u)**.533,0xb75948,'horn',n=8,wide=Z,flatten=.758)
    # The hooked nail is a short offshoot of the dorsal plate.
    tube([site(x,y) for x,y in [(1648,457),(1671,463),(1691,473),(1703,483),(1712,496),
                                    (1714,509),(1713,523),(1711,534),(1706,546)]],
         lambda u:.0012+.0156*sin(pi*(.09+.91*u))**.86,
         lambda p,u,v:tint(0xd57648,0x8f271c,.78*u),'horn',n=21,steps=5,wide=Z,flatten=.637)
    section('Pip • tomia','head')
    seam=[]
    for i in range(104):
        t=i/103;x=mix(533,1694,t)
        _,edge,_,_,r,w,_=section_at(x)
        seam.append([(site(x,edge+3.2+3.72*cos(TAU*j/24),min(r,w)*.998*sin(TAU*j/24)),t,j/24) for j in range(24)])
    sweep(seam,0x4b2924,'seam')
    section('Pip • gular membrane','pouch')
    rings=[]
    for i in range(171):
        u=i/170;x=mix(354,1677,u)
        _,edge,rim,base,_,width,r=section_at(x)
        # The skin gathers under the jaw. A rounded throat gives way
        # to a thin elastic edge under the distal halves of the rami.
        raised=smooth(392,556,x)
        y=mix(338.,mix(edge,rim,.591),raised)
        y=min(y,base-3.)
        transition=smooth(489,1010,x)
        row=[]
        for j in range(132):
            a=TAU*j/132
            c=cos(a);s=sin(a)
            h=.5+.5*c
            t=sin(5.37*u+.933*c)
            fold=sin(30*c+2.37*t)+.49*sin(67.*c-3.7*u)+.31*cos(101*c+11*u)
            crease=fold*max(0,1-abs(c))**.81*(1.92-1.11*transition)+.72*sin(55*u+12*c)
            b=smooth(354,423,x)*smooth(1677,1597,x)
            z=(r+crease*b)*s*(1+.122*c)
            py=mix(base,y,h)+b*.629*crease
            row.append((site(x,py,z),u,h))
        rings.append(row)
    sweep(rings,lambda p,u,v:tint(0xc38830,0xf4ca69,.533+.29*v),'pouch')
    # The two edges of the lower jaw are separate from the gathered sac.
    for s in [-1,1]:
        rings=[]
        for i in range(158):
            u=i/157;x=mix(554,1696,u)
            _,edge,bottom,_,r,w,_=section_at(x)
            start=smooth(555,603,x)
            cap=smooth(1697,1652,x)
            lip=(edge+3.+bottom)*.5
            h=(bottom-edge-3.)*.5*(.16+.84*start)
            z=s*(w-5.9)*(.948+.052*start)
            width=mix(17.,8.9,u)*(.35+.65*start)*(.33+.67*cap)
            row=[]
            for j in range(36):
                a=TAU*j/36
                c=cos(a)
                row.append((site(x,lip-sign_power(c,.788)*h,z+s*width*sign_power(sin(a),.756)),u,.5+.5*c))
            rings.append(row)
        sweep(rings,lambda p,u,v:tint(0x898c93,0xe39b83,smooth(.04,.91,u)),'horn')
        tube([site(x,section_at(x)[2]-2.,s*(section_at(x)[5]-2.)) for x in range(592,1677,11)],
             lambda u:.00072+.0021*sin(pi*u)**.663,0xd4a35e,'horn',n=6)
