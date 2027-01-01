"""Adult white pelican. Coordinates match the hand-built bicycle and web rig."""
import anatomy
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
    anatomy.head(neck_rig)
    section('Pip • tail fan','tail')
    for j in range(-9,10):
        t=j/9
        tip=V((-1.271+.078*abs(t),1.188+.048*t*t+rng.uniform(-.024,.021),.24*t))
        feather([(-.654,1.53,.143*t),(-1.013,1.373,.174*t),tip],
            rng.uniform(.038,.056),tint(0xcac8bb,white,rng.random()*.861),Z,.132,k=12,n=10,ridge=.099)
    for j in range(-7,8):
        t=j/7
        feather([(-.49,1.664,.109*t),(-.84,1.576,.175*t),
           (-1.194+.084*abs(t),1.31+.037*cos(j),.195*t)],.057,
           tint(pearl,white,rng.random()),Z,.187,k=12,n=10,ridge=.13)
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

    # Scale the globe, eyelids, tendons and all their profiles about the
    # opening in the skull, including the underside of each eyelid.
    points=PARTS['Pip • orbital mantle'][0]
    for i,(x,z,y) in enumerate(points):
        a=V((EYE[0],EYE[2] if z>0 else -EYE[2],EYE[1]))
        points[i]=tuple(a.lerp(V((x,z,y)),.789))

def arms():
    import grip
    wing=[
        (-1.193,1.232,.132,.005,.006),(-1.069,1.294,.152,.072,.051),
        (-.911,1.379,.198,.124,.074),(-.693,1.471,.254,.184,.108),
        (-.461,1.552,.301,.213,.127),(-.239,1.592,.322,.224,.129),
        (-.039,1.601,.331,.182,.114),(.12,1.527,.353,.148,.089),
        (.276,1.416,.352,.104,.076),(.422,1.334,.343,.081,.064),
        (.569,1.304,.315,.041,.053),(.659,1.296,.302,.018,.046),
        (.708,1.287,.301,.011,.026)]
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
            return tint(tint(ink,pearl,smooth(-1.111,-.898,p.x)),0x393836,smooth(.394,.626,p.x))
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
                t=mix(root,tip,u)+.048*sin(pi*u)
                r=width*(.008+.99*sin(pi*(.189+.811*u))**.692)
                o=mix(-.018,height,smooth(.09,.827,u))+.0048*sin(pi*u)*sin(17.*tip+6.8*u)
                # Coverts droop beyond their spine, with occasional lifted
                # tips rather than a regular stack of hard highlights.
                droop=.012+.007*sin(7.529*tip+11.31*begin)
                loose=smooth(.61,.994,u)**2
                age=.002*sin(17.*tip+26.3*u)
                row=[]
                for j in range(n):
                    a=j*TAU/n;w=cos(a);v=sin(a)
                    h=o+r*(.012*v+.022*(1-w*w))+.0031*(1.-w)*sin(pi*u)+age*loose
                    p=skin(mix(begin,end,u)-.064*r*w,t+w*r,h)
                    p.y-=loose*droop*(.88+.51*w)
                    p.x-=loose*.0053*sin(13.4*tip+5.29*w)
                    row.append((p,u,.5+.5*w))
                rings.append(row)
            def dyed(p,u,v):return tint(col,0xe2d5c1,.135*u) if col!=night else tint(night,peacock,.37*u)
            sweep(rings,dyed,'vane')
        # Primary and secondary flight feathers.
        for i in range(11):
            t=i/10
            blade(3.772+.171*t,.323+2.734*t,.21+2.51*t,.51+2.46*t,.227,.018,night)
        # Scapulars and coverts overlap diagonally. The greater coverts run
        # parallel to the first row, the shorter ones turn over the elbow.
        for row in range(7):
            count=12+row//2
            for i in range(count):
                t=(i+rng.uniform(-.171,.172))/(count-1)
                b=4.664+.434*row+.142*sin(t*TAU)
                e=.27+.783*row+.577*t+.19*sin(pi*t)+rng.uniform(-.229,.171)
                root=-.18+2.37*t+.09*row
                tip=.007+2.916*t+.137*row
                width=rng.uniform(.207,.322)*(1-row*.021)
                f=rng.random()
                blade(b,e,root,tip,width,.026+.00219*row+.007*f,tint(0xe5dfd4,0xfffcf9,f))
        # A lighter mantle folds over the upper arm. Scapular feathers
        # conceal the dark rows on the flank until the wings extend.
        for j in range(39):
            t=j/38
            row=j%3
            x=2.37+4.231*t+.235*sin(t*25)
            end=max(.42,x-1.452+.264*sin(j*5.74))
            blade(x,end,-.331+.297*row,1.098+.32*row+.116*sin(j),
                rng.uniform(.243,.362),.047+rng.uniform(.0,.008),tint(snow,white,rng.random()))
        for i in range(12):
            t=i/11
            blade(6.02+rng.random()*.55,10.43-.72*t+rng.uniform(-.246,.197),-.12+2.81*t,.121+2.971*t,
                rng.uniform(.202,.281),.017,tint(pearl,white,rng.random()))
        for i in range(10):
            t=i/9
            blade(6.03,8.278-.69*t+rng.random()*.45,.13+2.613*t,.002+3.33*t,.302,.029,tint(pearl,snow,rng.random()))
        # Staggered small coverts lie over the curved roots of the primary vanes.
        for i in range(8):
            t=i/7
            blade(6.447+.11*cos(6*t),8.921+.724*sin(4*t)+.157*cos(11*t),
                -.762+3.79*t,-.713+3.86*t,.287,.032,
                tint(0xc2c5ca,pearl,.227+.512*rng.random()))
        grip.hand(s,side,fold)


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
          (.073,.044,0,.019,.047),(.092,.043,0,.006,.022)],0xd6987f,'sole',n=27,steps=3,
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
            amber=tint(0xb86552,0xe69972,smooth(.119,.88,u))
            return tint(amber,0xf2b593,.563*sin(pi*v))
        sweep(rings,web,'web')
    for k in range(4):
        thickness=.69 if k==0 else 1.018 if k==2 else .889
        def radius(u):
            section=spline([(.025,),(.026,),(.0183,),(.0191,),(.016,),(.014,),
                        (.015,),(.013,),(.0147,),(.0111,),(.004,)],u)[0]
            return thickness*(section+.00073*sin(49.2*u))
        points=[digit(k,i/30) for i in range(31)]
        tube(points,radius,lambda p,u,v:tint(0xb46751,0xeaa680,u),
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
        # The knee is concealed in a continuous feathered envelope.
        # The two joints share a belt of skin across the bend rather
        # than having a ball or a cap on either end of the tibia.
        section('Pip • breeches '+side,'thigh'+side)
        curve=[hip+Y*.095,hip+Y*.018,hip.lerp(knee,.423),hip.lerp(knee,.73),
            knee.lerp(hip,.121).lerp(hock,.053),knee.lerp(hock,.191),
            knee.lerp(hock,.384),knee.lerp(hock,.532),knee.lerp(hock,.68),
            knee.lerp(hock,.784),knee.lerp(hock,.85)]
        cover=[.129,.144,.129,.117,.111,.108,.099,.081,.061,.044,.022]
        def muscle(u):
            return spline([(a,) for a in cover],u)[0]
        def stockings(p,u,v):
            if u<.19:return ('chest','thigh'+side,smooth(.017,.185,u))
            return ('thigh'+side,'leg'+side,smooth(.267,.568,u))
        tube(curve,muscle,lambda p,u,v:tint(0xede4dc,0xd8afa1,smooth(.721,1.,u)),
             'down',n=36,steps=6,wide=Z,flatten=lambda u:1.18-.157*u,bone=stockings)
        section('Pip • tarsometatarsus '+side,'shin'+side)
        # One loft from the distal tibia to the sole avoids spherical caps at
        # the joints. Blend weights before and after each turning point.
        direction=(ankle-hock).normalized()
        toward=V((-direction.y,direction.x,0)).normalized()
        cross=direction.cross(toward).normalized()
        def centre(t):
            return hock.lerp(ankle,t)+toward*(.009*sin(pi*t))
        def radius(u):
            return spline([(.043,),(.042,),(.037,),(.033,),(.03,),(.029,),(.029,),
                    (.03,),(.031,),(.033,),(.037,)],u)[0]
        def bare(p,u,v):
            heat=.5+.337*sin(TAU*v)+.174*sin(127*u+cos(TAU*v)*.716)
            tone=tint(0xd59583,0xa36859,heat)
            back=smooth(.031,.29,u)*smooth(.939,.727,u)
            return tint(tone,0xad7b6b,.226*back+.139*sin(v*TAU))
        base=pedal(s)
        samples=[(knee.lerp(hock,.41),.042),(knee.lerp(hock,.62),.045),
                 (knee.lerp(hock,.81),.037),(knee.lerp(hock,.929),.041),
                 (hock,.044)]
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
        foot(s,side)

def make():
    plumage()
    anatomy.bill()
    eyes()
    anatomy.seat_orbit()
    arms()
    legs()
