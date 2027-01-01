"""Folded hand-wing. The long primaries drape over the brake lever,
the shorter vanes curl behind the bar, and the alula can flick the bell."""
from studio import *


def hand(s, side, arm):
    palm='palm'+side
    bow='arch'+side
    hook='hook'+side
    purse='clasp'+side
    section('Pip • folded primaries '+side,palm)

    def bind(p,u,v):
        if u<.463:
            return arm(p,u,v)
        if u<.797:
            return (palm,bow,smooth(.498,.742,u))
        return (bow,hook,smooth(.797,.898,u))

    def fold(p,u,v):
        if u<.473:
            return arm(p,u,v)
        return (palm,purse,smooth(.55,.86,u))

    def blade(axis,width,roll,rig,number,base=0x2a3541,thumb=False):
        n=20
        k=42 if thumb else 60
        pts=path(axis,k)
        rings=[]
        quill=[]
        for i,p in enumerate(pts):
            u=i/k
            along=(pts[min(i+1,k)]-pts[max(0,i-1)]).normalized()
            span=perp(along,Z if not thumb else X)
            span=Matrix.Rotation(roll*(.38+.62*u)+.121*sin(5*u+number),3,along)@span
            out=span.cross(along)
            # Close both vanes around the shaft with an unequal camber.
            half=width*(.018+.982*sin(pi*(.148+u*.852))**.419)
            half*=(1-.177*smooth(.529,.812,u))*(1. if thumb else 1.34-.34*smooth(.209,.634,u))
            cup=half*(.218 if thumb else .184)
            thick=half*((.201+.109*(1-u)) if thumb else (.133+.117*(1-u)))
            row=[]
            for j in range(n):
                t=TAU*j/n
                w=cos(t)
                a=.995+.116*w
                split=.049*sin(72*u-4*w+number)*sin(23*u)**2*smooth(.71,1,abs(w))
                h=cup*(1-w*w)+thick*sin(t)+.122*half*w
                h+=.00138*sin(27*u+number)*w*w
                q=p+(half*w*(a+split))*span+h*out
                q.z*=s
                row.append((q,u,.5+w*.5))
            rings.append(row)
            a=p+(cup+thick*.953)*out
            a.z*=s
            quill.append(a)

        def dye(p,u,v):
            charcoal=tint(base,0x3f3c39,.77)
            root=tint(0xe7ddd2,charcoal,smooth(.079,.651,u))
            tip=tint(root,0x252422,.674*smooth(.582,1,u))
            edge=smooth(.78,1,abs(2*v-1))
            return tint(tip,0x908678,(.111+.047*sin(number+14*u))*edge)

        sweep(rings,dye,'feather',rig)
        tube(quill,lambda u:.00026+.00114*(1-u)**.81,
             lambda p,u,v:tint(0xa6a19a,0x433e3b,smooth(.219,.892,u)),
             'feather',n=7,bone=rig)

    # Axes are in the right-hand frame until the last step. Each line
    # corresponds to the same fraction of the neighbouring rachis.
    for j in range(7):
        t=j/6
        z=.232+.166*t
        ridge=sin(pi*t)
        pts=[
            (.254-.014*j,1.368+.026*ridge,.319+.039*t),
            (.387,1.351+.045*ridge,.269+.134*t),
            (.512,1.312+.043*ridge,.244+.152*t),
            (.583,1.295+.035*ridge,.229+.168*t),
            (.651,1.292+.022*ridge,z)
        ]
        if j in (2,3,4):
            shift=j-3
            h=abs(shift)
            a=shift*.025
            pts.extend([
                (.735,1.295-.004*h,.309+1.08*a),
                (.794,1.283-.002*h,.309+a),
                (.829-.004*h,1.247-.001*h,.309+.91*a),
                (.842-.002*h,1.197+.007*h,.309+.847*a),
                (.8591-.0021*h,1.153+.009*h,.309+.981*a),
                (.8621-.0021*h,1.116+.023*h+.006*shift,.309+.962*a)
            ])
            # The rocker bears on the forward face of the lever, with the
            # adjacent primaries brushing the two sides.
            blade(pts,.0231+.0015*ridge,.24-.127*shift,bind,j,
                  [0x43413e,0x363432,0x323233][j-2])
        else:
            if j==0:
                pts.extend([(.683,1.284,.229),(.702,1.267,.218),
                            (.71,1.246,.211),(.706,1.22,.207),
                            (.691,1.211,.209),(.676,1.212,.212)])
            if j==1:
                pts.extend([(.708,1.287,.249),(.753,1.264,.251),
                            (.788,1.239,.255),(.79,1.199,.257),
                            (.766,1.162,.262),(.744,1.148,.268)])
            if j==5:
                pts.extend([(.729,1.293,.365),(.787,1.269,.365),
                            (.816,1.231,.364),(.816,1.191,.365),
                            (.798,1.158,.362),(.765,1.141,.355)])
            if j==6:
                pts.extend([(.695,1.275,.394),(.732,1.246,.384),
                            (.743,1.216,.375),(.736,1.19,.368),
                            (.712,1.183,.359),(.689,1.189,.349)])
            blade(pts,.022+.0013*(j%2),-.24+.104*j,fold,j,
                  [0x3e3934,0x474442,0,0,0,0x363336,0x383733][j])

    if s>0:
        section('Pip • bell alula',palm)
        def flick(p,u,v):
            if u<.28:return arm(p,u,v)
            return (palm,'alula',smooth(.275,.622,u))
        blade([(.321,1.36,.328),(.411,1.332,.279),(.468,1.307,.233),
               (.493,1.276,.197),(.499,1.26147,.164),(.507,1.26207,.143),
               (.514,1.26,.116)],.021,-.316,flick,9,0x2e3846,True)
