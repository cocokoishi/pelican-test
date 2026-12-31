"""A bias-cut silk flying scarf. The two closed ribbons meet under the left
turn of the knot. Width coordinates survive rolling the selvage and pleats."""
from studio import *
import json
from random import Random
from pathlib import Path

pattern=json.loads((Path(__file__).resolve().parents[2]/'src/actor/silk.json').read_text())
rng=Random(4227)
cherry=0xbc191e
edge=0xe44a32
claret=0x81101b


def drape(sample,steps,width,dye,mat='velvet',rig='chest',loop=False):
    # Variable thickness along a folded edge. Store flat coordinates on both
    # faces, so light hitting the reverse still reveals the same woven pattern.
    rings=[]
    for i in range(steps+(not loop)):
        u=i/steps
        row=[]
        for j in range(2*width):
            v=min(j,2*width-j)/width
            x=2*v-1
            w=0 if not j%width else (1 if j<width else -1)
            row.append((sample(u,x,w),u,v))
        rings.append(row)
    sweep(rings,dye,mat,rig,loop)


def collar():
    section('Pip • pleated scarf','chest')
    neck=profile([(1.725,.102,.215,.262),(1.77,.116,.194,.232),
                  (1.864,.132,.156,.18),(1.973,.116,.139,.142),
                  (2.092,.062,.136,.136)])
    start=2.646
    def point(u,v,w,turn):
        a=start+TAU*u
        c,s=cos(a),sin(a)
        near=exp(-20*sin(pi*u)**2)
        arc=.488*sin(2*a-.6)+.197*cos(5*a+.67)+.089*sin(9*a+.21)
        h=1.909+.027*c+.013*arc+.019*near+.009*sin(2*a-1.06)
        h+=.009*sin(2*a+.819*v)+.0037*sin(5*a+1.73*v)
        # Cross the two turns under the jaw, drawing both ends into the knot.
        if turn:
            h+=(.038*sin(a-.41)-.006+.008*s)*(1-.84*near)
            h+=.047*v*(1-.437*near)
        else:
            h+=.095*v*(1-.427*near)
        centre,rx,rz=neck(h)
        phase=(5.13 if turn else 8.39)*v+2.1*arc+.27*sin(7*a+3*v)
        soft=.5+.5*sin(phase)
        fill=.019+.013*soft**.76
        if turn:fill+=.023+.005*cos(2*a+1.1)*v
        fill+=.0078*sin(3.937*v-2*a+.51)+.004*cos(5*a+3*v)+.0025*cos(2*phase-.41)
        fill+=.0021*sin(11*a-2*v)+.00134*sin(23*a+9*v)
        fill+=.009*(1-v*v)+.012*near
        lip=exp(-((abs(v)-.936)/.062)**2)
        fill+=.0029*lip
        fill=mix(fill,.026 if turn else .0036,abs(v)**5)
        fill+=w*(.0031+.0018*lip)
        return V((centre+c*(rx+fill),h+.0031*cos(phase),s*(rz+fill)))
    for layer in range(2):
        def sample(u,v,w):return point(u,v,w,layer)
        def dye(p,u,v):
            return tint(0xaa141c if not layer else 0xb5161c,0xda2924,.38+.201*sin(9*v+u*TAU))
        drape(sample,143,30 if not layer else 19,dye,loop=True)
        for sign in [-1,1]:
            tube([sample(i/143,sign,0) for i in range(143)],
                 .0026,0xad181f if sign<0 else 0xca261e,'thread',n=7,loop=True)


def knot():
    section('Pip • scarf knot','chest')
    # The tails emerge through a gathered diagonal turn. Its fluted
    # section runs from under the collar through the rolled outer loop.
    folds=[]
    for i in range(51):
        u=i/50
        x,y,z,h,w=spline([
            (.051,1.928,.172,.028,.019),(.011,1.919,.147,.056,.038),
            (-.061,1.936,.121,.062,.061),(-.11,1.939,.113,.066,.054),
            (-.139,1.937,.117,.059,.044),(-.164,1.945,.118,.049,.037),
            (-.172,1.941,.111,.038,.024),(-.174,1.937,.113,.022,.009)],u)
        row=[]
        for j in range(54):
            a=TAU*j/54
            r=.0056*sin(5*a-4.997*u)+.0032*sin(8*a+6.3*u)+.0021*cos(3*a-.73*u)
            row.append((V((x-.025*cos(a)*sin(pi*u),y+(h+r)*cos(a),z+(w+r)*sin(a))),u,j/54))
        folds.append(row)
    sweep(folds,lambda p,u,v:tint(0x891324,0xbc1c24,.671+.247*sin(8.13*v+u*7)),'velvet')

    def tuck(u,v,w):
        a=-.86+TAU*u
        x=-.071+.026*sin(a)+.043*v
        y=1.932+.065*cos(a)+.023*v+.008*sin(3*a)
        z=.118+.056*sin(a)-.024*v+.011*cos(2*a+1.2)
        crease=.0022*w+.006*cos(6*v-2*a)+.0027*sin(11*v+a)-.012*v**4
        return V((x,y+cos(a)*crease,z+sin(a)*crease))
    drape(tuck,56,17,0xb31821,loop=True)

    def loop(u,v,w):
        a=-1.72+TAU*u
        c,s=cos(a),sin(a)
        mid=v+.082*sin(2*a-.36)
        fold=5.57*mid+.536*sin(2*a)+.267*cos(a+.386*mid)
        cover=.0032*w+.0046*cos(2*a+mid)+.0057*cos(fold)-.0026*sin(2.41*fold)
        cover+=.0041*(1-v*v)+.0019*sin(9*a+6*v)+.0033*sin(3*a+1.731*v)
        cover+=.0033*exp(-((abs(v)-.91)/.086)**2)-.0112*v**6
        x=-.109+.043*mid-.023*c-.012*s-.005*sin(3*a+mid)
        y=1.932+c*(.068+cover)+.012*v-.014*sin(a-.562)
        z=.118+s*(.062+cover)+.014*mid+.006*cos(a-.2)
        return V((x,y,z))
    drape(loop,78,23,lambda p,u,v:tint(0xac121c,0xe03022,.263+.268*v+.172*sin(u*TAU)),loop=True)
    for sign in [-1,1]:
        tube([loop(i/78,sign,0) for i in range(78)],.0026,0xcd2e22,'thread',n=7,loop=True)


def trail(j,chord):
    root=V(chord['anchor'])
    length=chord['length']
    n=pattern['links']
    def skin(p,u,v):
        t=clamp(u)*n
        a=min(n-1,int(t))
        return ('silk%d_%02d'%(j,a),'silk%d_%02d'%(j,a+1),t-a)
    section('Pip • silk streamer '+str(j),skin)
    def sample(u,v,w):
        # Broad cloth opening out of a tightly gathered knot. The cut on
        # the bias and the rolled edge make each end catch the light.
        d=length*u
        fan=1-exp(-6.72*u)
        width=.5*chord['width']*(.237+.744*fan+.082*sin(3.57*u))
        r=sin(3.8*v+2.361*u-.33*j)+.416*cos(8.631*v+5.09*u+j)
        crinkle=sin(6.89*v-10.1*u+j)+.529*sin(13.71*v+14.32*u)
        curve=(.009+.004*fan)*r+.0043*crinkle+.00113*sin(27*v-15*u+2*j)
        curve*=.573+.427*fan
        rolled=exp(-((abs(v)-.926)/.079)**2)
        h=curve+.00373*rolled+w*(.00163+.00166*rolled)
        fork=.063*(1-abs(v))+.009*sin(5*v+2*j)+.0107*v
        x=-d+fork*u**15-.014*fan*v*sin(5.461*u+j)
        y=v*width+.00172*sin(5.127*v-.91*u)
        return root+V((x,y,h))
    def dye(p,u,v):
        return tint(0xb7191e,0xdd2926,.326+.192*sin(7.88*v-2*u))
    steps=9*n
    drape(sample,steps,26,dye,'silk',skin)
    for sign in [-1,1]:
        tube([sample(i/steps,sign,0) for i in range(steps+1)],
             .00179,0xe24426,'thread',n=6,bone=skin)
    def ew(p,u,v):return skin(p,1,v)
    tube([sample(1,i/26-1,0) for i in range(53)],.00198,0x931322,'thread',n=6,bone=ew)
    for i in range(42):
        a=sample(1,rng.uniform(-1,1),0)
        d=rng.uniform(.0024,.016)
        b=a+V((-d,rng.uniform(-.003,.003),rng.uniform(-.004,.004)))
        tube([a,a.lerp(b,.42)+Z*rng.uniform(-.003,.003),b],
             lambda t:.00047-.00038*t,tint(cherry,edge,rng.random()),'thread',n=4,bone=ew)


def make():
    collar()
    knot()
    for i,p in enumerate(pattern['tails']):trail(i,p)
