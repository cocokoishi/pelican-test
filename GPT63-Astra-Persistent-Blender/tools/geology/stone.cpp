// Signed distance fields in local coordinates, positive outside. Rock is
// deposited in beds, split by faults, warped, then cut by the high tide line.
// The zero isosurface is sampled offline by quarry.py.
#include <algorithm>
#include <cmath>
#include <cstdint>
using namespace std;

namespace rock {
inline float sat(float v) {return max(0.f, min(v, 1.f));}
inline float mix(float a,float b,float t){return a+t*(b-a);}
inline float step(float a,float b,float x){
  float u=sat((x-a)/(b-a));return u*u*(3.f-2.f*u);
}
inline float square(float x){return x*x;}
inline float sqrLength(float x,float y){return x*x+y*y;}
inline float length(float x,float y){return sqrtf(sqrLength(x,y));}
inline float smx(float a,float b,float r){
  return max(a,b)+.25f/r*square(max(r-fabsf(a-b),0.f));
}
inline float smn(float a,float b,float r){return -smx(-a,-b,r);}
inline uint32_t hash(uint32_t x){
  x^=x>>16; x*=0x7feb352du;
  x^=x>>15; x*=0x846ca68bu;
  return x^(x>>16);
}
inline float h(uint32_t n){return float(hash(n)>>8)*(2.f/16777216.f)-1.f;}
constexpr uint32_t X=0x921938cbu,Y=0x325672abu,Z=0x5bbd69e3u;
inline float interp(float u){return u*u*(3.f-2.f*u);}
inline float noise(float x,float y,float z,uint32_t k){
  float fx=floorf(x),fy=floorf(y),fz=floorf(z);
  uint32_t n=X*int(fx)+Y*int(fy)+Z*int(fz)+k;
  x=interp(x-fx);y=interp(y-fy);z=interp(z-fz);
  float a=mix(mix(h(n),h(n+X),x),mix(h(n+Y),h(n+Y+X),x),y);
  n+=Z;
  float b=mix(mix(h(n),h(n+X),x),mix(h(n+Y),h(n+Y+X),x),y);
  return mix(a,b,z);
}
// A pair of neighbouring cells splits the block along its medial plane.
float fractured(float x,float y,uint32_t k){
  uint32_t a=int(floorf(x)),b=int(floorf(y));
  x-=floorf(x);y-=floorf(y);
  float r=8.f,s=8.f;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    uint32_t n=X*(a+i)+Z*(b+j)+k;
    float d=sqrLength(x-i-.5f-.327f*h(n),y-j-.5f-.327f*h(n+Y));
    s=min(s,max(r,d));r=min(r,d);
  }
  return sqrtf(s)-sqrtf(r);
}

struct Field{
  int type;
  uint32_t k;
  float tilt,rise,lean,taper,freq,split;
  Field(int typ,int seed):type(typ),k(hash(seed+1147)){
    tilt=h(k)*.127f;rise=h(k+1)*.13f;lean=h(k+2)*.164f;
    taper=.34f+.241f*h(k+3);
    freq=7.522f+1.92f*h(k+4);
    split=2.96f+1.257f*h(k+5);
  }
  float operator()(float x,float y,float z)const{
    float u=x,w=z,t=y,R=length(x,z);
    const bool port=type==2||type==3;
    // Drop interior and exterior samples which cannot reach the interface.
    if(port){
      if(R>1.54f||t>.15f)return .22f;
      if(R<.47f&&t<-.12f&&t>-.52f)return -.17f;
    }else if(type<=1){
      if(R>1.425f)return .25f;
      if(R<.231f&&t<.54f&&t>-.1f)return -.1f;
    }else if(type==4){
      if(fabsf(w)>.872f||fabsf(u)>1.846f)return .24f;
    }
    float band=y+.357f*(x*tilt+z*rise);
    // Tall cracks sway with depth. A second set cuts across them on a
    // shallower diagonal. Quantised steps form a lip at each bedding plane.
    float crest=noise(x*1.56f,t*1.891f,z*1.532f,k);
    float bank=noise(x*4.1f,t*3.03f,z*3.93f,k+1);
    float edge=noise(x*9.41f,t*7.71f,z*9.41f,k+2);
    float fine=noise(x*23.f,t*27.f,z*23.f,k+3);
    band+=.0417f*crest+.0172f*bank+.0058f*edge;
    float beds=band*freq;
    float strata=noise(u*.73f,beds*1.01f,w*.661f,k+4);
    float steps=noise(u*1.38f,beds*2.46f,w*1.245f,k+5);
    float grit=abs(noise(u*5.78f,beds*5.14f,w*5.37f,k+6));
    float shelf=(.658f*strata+.155f*steps+.19f*(grit-.42f));
    float q=u+.093f*t+.037f*crest+.019f*edge;
    float r=w+.051f*t+.033f*bank+.007f*edge;
    float splitA=fractured(q*split,r*(split+.711f),k);
    float splitB=fractured(6.f*q-.44f*r,6.854f*r+.16f*q,k+7);
    float fault=(1.f-step(.0f,.171f,splitA))*.082f+(1.f-step(.001f,.206f,splitB))*.033f;
    float flute=noise(9.56f*q,t*1.23f,9.313f*r,k+8);
    float chips=(.028f*edge+.016f*fine+.014f*steps+.012f*grit);
    float wear=chips+.041f*bank+.058f*flute+.038f*shelf+fault;
    if(type<=1){
      bool lit=type==1;
      float v=sat(t);
      float along=u+tilt*v+.091f*crest;
      float across=w+rise*v+.095f*bank;
      float a=along*.937f-across*.249f,b=across*1.031f+along*.283f;
      float side=max(1.069f*length(a*.901f,b*.907f)-.035f,
        max(fabsf(a)*1.061f,fabsf(b)*1.097f));
      float rad=1.f-v*(lit?.159f:taper)+.064f*strata;
      float odd=noise(3.354f*q,.71f*t,3.483f*r,k+9);
      float wall=side-rad+.178f*odd+.123f*crest+wear;
      wall+=.0923f*expf(-square((t-.039f+.021f*bank)*17.f));
      wall-=.137f*step(.17f,-.062f,t);
      // Corbelled outer columns detached by erosion.
      float radius=R+.092f*odd+.097f*bank;
      float col=radius-(.973f-v*.116f)+fault*1.59f+flute*.067f+chips;
      col=smx(col,t-.578f+.289f*odd+.106f*crest,.073f);
      wall=smn(wall,col,.039f);
      // Flats under settlements, uneven talus elsewhere.
      float saddle=(lit?.041f:.142f)*crest+bank*.068f+.131f*lean*u+.24f*rise*w+.046f*edge+fine*.017f;
      float cap=saddle-(lit?.129f:.21f)*step(.51f,.93f,R);
      cap*=lit?step(.38f,.69f,R):1.f;
      float top=t-1.f-cap;
      if(lit)wall=min(wall,R-.414f);
      float d=smx(top,wall,.052f);
      d=smx(d,R-1.32f+chips,.04f);
      return max(d,-t-.157f);
    }
    if(port){
      bool spire=type==3;
      float depth=spire?6.7f:2.63f;
      float a=sat(-t/depth);
      float waves=noise(q*2.52f,t*1.39f,r*2.51f,k+9);
      float ends=1.f-.49f*step(.38f,1.f,a)-.31f*step(.661f,1.f,a)-.19f*a;
      float width=spire?1.f-.091f*a+.294f*a*a:ends;
      float tapering=step(-.061f,-.61f,t);
      float radius=length(x+tilt*a,z+rise*a);
      float face=radius-(width+.042f)+.131f*waves+.117f*crest+wear;
      float topRing=R-1.061f+.081f*waves+.068f*crest+wear*.709f;
      float base=mix(topRing,face,tapering);
      // Large horizontal sheets broken up by deeper, near-vertical fissures.
      float column=radius-width+.134f*flute+chips+.258f*waves+.072f*bank+fault*1.286f;
      float terrace=.128f+.372f*(.56f+crest)+.117f*edge;
      column=max(column,t+terrace);
      column=max(column,-t-depth*(.517f+.244f*bank+.171f*flute));
      base=smn(base,column,.044f);
      base=smx(base,R-1.458f+.059f*bank,.037f);
      base=min(base,R-.846f+3.12f*max(0.f,-t-.198f));
      float breakage=step(.751f,1.103f,R);
      float top=t-.003f-breakage*(.092f*bank+.0417f*edge-.041f*grit-.148f*breakage);
      float d=smx(base,top,.064f);
      return smx(d,-t-depth+crest*.328f+bank*.237f,.091f);
    }
    if(type==4){
      // Continuously carve a sea cave through a thick disjointed headland.
      float a=abs(u-.028f*crest-.087f*t);
      float ceiling=1.537f+.148f*crest+.078f*strata+.054f*bank+.031f*edge+.215f*tilt*u;
      float side=a-1.536f+.162f*(t-.4f)+.061f*bank;
      float wall=fabsf(w+.141f*crest+.107f*tilt*u)-.473f+.069f*t-.094f*steps;
      float body=smx(smx(wall,side,.149f),t-ceiling,.132f)+wear;
      float cut=1.f-length(a*1.136f,max(0.f,t-.036f)*1.062f)+.018f*crest+.091f*bank+.086f*steps;
      cut+=.024f*flute+.147f*wear;
      return max(smx(body,cut,.097f),-t-.16f);
    }
    // Fractured boulders, used both as scree and secondary outcrops.
    float block=smx(max(abs(x+t*tilt)*1.39f,max(abs(z-x*rise)*1.11f,abs(t)*1.174f)),length(R,t),.1f);
    return block-.96f+wear*.818f+.156f*crest;
  }
};
}

extern "C" void sample(float* out,const float* start,const float* delta,int nx,int ny,int nz,int type,int seed){
  rock::Field field(type,seed);
  for(int i=0;i<nx;i++)for(int j=0;j<ny;j++)for(int k=0;k<nz;k++){
    float x=start[0]+delta[0]*i,y=start[1]+delta[1]*j,z=start[2]+delta[2]*k;
    *out++=field(x,y,z);
  }
}
