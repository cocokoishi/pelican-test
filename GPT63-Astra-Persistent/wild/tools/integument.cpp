// Deterministic feather and skin atlases. The spaces between the barbs are
// true alpha cutouts. Use a linear sampler for all files produced here.
// g++ -O3 -std=c++17 integument.cpp -lwebp -o plumage
#include <webp/encode.h>
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <stdexcept>
#include <string>
#include <vector>
using u8 = uint8_t;
using namespace std;
const float tau=6.283185307179586f;
float sat(float x){return min(max(0.f,x),1.f);}
float fract(float x){return x-floorf(x);}
float smooth(float a,float b,float t){
  t=sat((t-a)/(b-a));return t*t*(3-2*t);
}
float mix(float a,float b,float k){return a+(b-a)*k;}
float gauss(float x,float w){return expf(-x*x/(w*w));}
float texRand(int x,int y=0){
  uint32_t v=uint32_t(x)*0x9e3779b9u^uint32_t(y)*0xc512491bu;
  v^=v>>16;v*=0x7feb352du;v^=v>>15;v*=0x846ca68bu;v^=v>>16;
  return v/4294967296.f;
}
u8 channel(float s){return u8(255*sat(s)+.5f);}
struct Image{
  int w,h;
  vector<u8> pixels;
  Image(int w,int h):w(w),h(h),pixels(w*h*4,0){}
  void put(int x,int y,float r,float g,float b,float alpha=1){
    if(x<0||x>=w||y<0||y>=h)return;
    auto p=pixels.data()+4*(y*w+x);
    p[0]=channel(r);p[1]=channel(g);p[2]=channel(b);p[3]=channel(alpha);
  }
  void line(float x,float y,float c,float a,float radius){
    for(int j=int(y)-3;j<=int(y)+3;j++)for(int i=int(x)-3;i<=int(x)+3;i++){
      if(i<0||j<0||i>=w||j>=h)continue;
      const int k=4*(j*w+i);
      float strength=sat(radius+.55f-hypotf(i-x,j-y))*a;
      if(strength<.003f)continue;
      const float base=pixels[k+3]/255.f;
      float alpha=base+strength*(1-base);
      float v=(strength*c+base*(1-strength)*(pixels[k]/255.f))/alpha;
      put(i,j,v,v,v,alpha);
    }
  }
  void save(string name, float q=94.f){
    u8* bytes=nullptr;
    size_t n=WebPEncodeRGBA(pixels.data(),w,h,w*4,q,&bytes);
    if(!n)throw runtime_error("webp encode");
    FILE* f=fopen((name+".webp").c_str(),"wb");
    if(!f)throw runtime_error("open");
    fwrite(bytes,1,n,f);fclose(f);WebPFree(bytes);
    printf("%s %zu\n",name.c_str(),n);
  }
};
void vane(bool primary) {
  const int w=512,h=1536;
  Image a(w,h);
  for(int j=0;j<h;j++)for(int i=0;i<w;i++){
    const float y=(j+.5f)/h;
    const float x=(i+.5f)*2/w-1.f;
    const float girth=primary ?
      .924f*powf(max(0.f,sinf(tau*.5f*powf(y,.89f))),.29f)*(1-.2f*y) :
      .902f*powf(max(0.f,sinf(tau*.5f*powf(y,1.45f))),.368f);
    const float spine=.052f*sinf(4.1f*y)+.008f*sinf(15*y);
    const float u=fabsf(x-spine);
    const float a1=u*(.29f-.124f*y);
    const float f=y-a1*(1.0f-.46f*u)+.014f*sinf(y*14+u*3)*u;
    const float b=f*(primary?275.f:187.f)+(x>spine?400.f:0.f);
    const int n=int(floorf(b));
    const float barb=texRand(n,8);
    const float decay=smooth(.56f,0.f,y);
    const float end=(barb-.47f)*(.034f+.16f*decay);
    const float notch=texRand(n,7)>.953f?.23f*texRand(n,23):0.f;
    const float w0=max(.011f,girth+end-notch);
    const float fiber=sinf(b*tau+.6f*texRand(i,j))*.5f+.5f;
    const float edge=smooth(w0+.006f,w0-.006f,u);
    const float split=smooth(.55f,.9f,u)*smooth(.96f,1.f,texRand(n,77));
    const float aR=mix(.024f,.0021f,y);
    const float center=gauss(u,aR);
    float c=.886f+.073f*(fiber-.5f)+.088f*(barb-.5f)
               +.038f*(texRand(i,j)-.5f)-.115f*gauss(u-aR*1.3f,aR*.62f)
               -.12f*powf(sat(u/girth),4.f)+.05f*sinf(u*6.f)+.095f*center;
    a.put(i,j,c,c,c,max(center,edge*(1-split)) * smooth(1.f,.992f,y));
  }
  a.save(primary?"primary":"vane",97);
}

// Flowing barbs incompletely zipped at the outside of a covert. The
// secondary branches peel into locks; only the short shaft is opaque.
void covert(){
  const int w=512,h=1536;
  Image a(w,h);
  auto spine=[](float y){
    return .495f+.017f*sinf(y*5.46f)+.008f*cosf(y*13.f);
  };
  for(int side: {-1,1}){
    for(int k=0;k<823;k++){
      const float s=(k+.17f*texRand(k))*.934f/823;
      const float wing=side>0?.459f:.403f;
      const float distance=.159f+.16f*sinf(s*tau*.5f)+.042f*sinf(s*8);
      const float end=s+min(.77f*(1.f-s),distance);
      const float e=powf(max(0.f,sinf(tau*.5f*powf(s,.952f))),.417f);
      const float tuft=.46f*sinf(s*64+side*.6f)+.44f*cosf(s*161+side*1.4f)+.19f*sinf(s*492.f);
      const float grow=.963f+.074f*tuft+.119f*(texRand(k,side)-.48f);
      const float reach=wing*e*grow;
      const float v0=texRand(k,3+side);
      const float rad=1.04f+.59f*texRand(k,6+side);
      const float ridge=texRand(k/5,12+side)-.5f;
      const float drift=texRand(k/16,19+side)-.5f;
      const float separation=texRand(k/26,23+side);
      const float notch=(separation>.75f?.056f:0.f)*drift;
      const float L=s+(end-s)*grow;
      for(int j=0;j<=457;j++){
        const float t=j/457.f;
        const float tail=t*t*t;
        float y=mix(s,L,t)+(.021f*drift+.009f*ridge+.019f*(v0-.5f)+notch)*tail;
        float x=spine(y)+side*(reach*(t*(1.6f-t*.6f))+t*t*.008f*sinf(y*13+t*7));
        const float value=.887f+.126f*(v0-.5f)+.112f*ridge+.061f*tuft-
              .093f*gauss(t-.018f,.017f)+.03f*sinf(t*10+ridge*3);
        const float thickness=rad*(1.0f-.674f*tail);
        a.line(x*w,y*h,value,.827f*smooth(1.f,.979f,t),thickness);
      }
    }
  }
  for(int j=0;j<h;j++){
    float t=(j+.5f)/h;
    float w0=3.1f*(1-t)+.295f;
    a.line(spine(t)*w,j,.869f+.095f*t,.861f*smooth(.989f,.926f,t),w0);
  }
  a.save("covert",97);
}
void down(){
  const int w=320,h=768;
  Image a(w,h);
  for(int k=1;k<=240;k++){
    const float x0=(texRand(k,1)-.5f)*.66f;
    const float end=.61f+texRand(k,2)*.365f-.11f*fabsf(x0);
    const float phase=tau*texRand(k,3);
    const float color=.60f+.38f*texRand(k,4);
    const float sway=(texRand(k,5)-.5f)*.19f;
    const float width=.56f+texRand(k,6)*1.24f;
    for(int j=0;j<end*h;j++){
      const float f=(j+.5f)/(end*h);
      const float x=.5f+.84f*x0*(.63f+.37f*f)+sway*f*f+
          .014f*sinf(f*8.f+phase)*(.2f+.8f*f*f)+.004f*cosf(f*22+phase)+.016f*sinf(f*3.8f);
      a.line(x*w,j,color,smooth(.05f,.12f,f)*smooth(1.f,.91f,f)*.88f,width*(1-.67f*f));
    }
  }
  a.save("plume",97);
}
int wrap(int n,int dim){return (n%dim+dim)%dim;}
float noise(float u,float v,int nx,int ny) {
  const float x=u*nx,y=v*ny;
  const int ix=int(floorf(x)),iy=int(floorf(y));
  const float tx=smooth(0,1,fract(x)),ty=smooth(0,1,fract(y));
  return mix(mix(texRand(wrap(ix,nx),wrap(iy,ny)),texRand(wrap(ix+1,nx),wrap(iy,ny)),tx),
             mix(texRand(wrap(ix,nx),wrap(iy+1,ny)),texRand(wrap(ix+1,nx),wrap(iy+1,ny)),tx),ty);
}
float cell(float u,float v,int nx,int ny) {
  const float x=u*nx,y=v*ny;
  const int cx=floorf(x),cy=floorf(y);
  float a=3,b=3;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    int ix=wrap(cx+i,nx),iy=wrap(cy+j,ny);
    float vx=x-(cx+i+.08f+.84f*texRand(ix,iy));
    float vy=y-(cy+j+.08f+.84f*texRand(iy,ix+73));
    const float d=vx*vx+vy*vy;
    b=min(b,max(a,d));a=min(a,d);
  }
  return sqrtf(b)-sqrtf(a);
}
void field(string mode,int w,int h,float k) {
  Image variation(w,h), normal(w,h);
  vector<float> height(w*h);
  for(int j=0;j<h;j++)for(int i=0;i<w;i++){
    const float u=float(i)/w, v=float(j)/h, grains=texRand(i,j)-.5f;
    const float broad=noise(u,v,5,9)-.5f;
    const float mid=noise(u,v,31,63)-.5f;
    const float dust=noise(u,v,141,230)-.5f;
    float top=0,albedo=0;
    if(mode=="gular"){
      const float s=u+.004f*mid+.0013f*dust;
      const float t=v+.021f*noise(u,v,9,8)+.007f*noise(u,v,22,21);
      const float pore=cell(s,t,41,95);
      const float ridge=smooth(.001f,.29f,pore);
      const float fold=noise(s,t,14,133);
      const float stria=noise(u,t,32,320)-.5f;
      top=.46f*ridge+.49f*fold+.24f*mid+.18f*dust+.11f*grains+.27f*stria;
      albedo=.77f+.13f*ridge+.095f*fold+.14f*broad+.061f*mid+.16f*stria+.09f*grains;
    } else if(mode=="bill"){
      const float t=v+.005f*broad+.0038f*mid;
      const float stria=noise(u,t,13,276)-.5f;
      const float scratch=noise(u,t,4,492)-.5f;
      const float pores=powf(noise(u,t,187,416),7);
      top=.15f*dust+.28f*mid+.32f*stria+.19f*scratch+.1f*grains-.17f*pores;
      albedo=.883f+.18f*broad+.144f*mid+.131f*dust+.128f*stria+.08f*scratch+.07f*grains-.37f*pores;
    } else if(mode=="scales"){
      const float sc=cell(u+.004f*mid,v+.008f*broad,31,35);
      const float ridge=smooth(.004f,.30f,sc);
      top=.5f*ridge+.12f*dust+.14f*mid+.22f*grains;
      albedo=.755f+.189f*ridge+.12f*grains+.20f*mid+.082f*broad;
    } else {
      const float t=v+.017f*noise(u,v,3,5)+.004f*noise(u,v,16,18);
      const float fine=noise(u,t,19,405)-.5f;
      const float vane=noise(u,t,8,191)-.5f;
      top=.15f*grains+.18f*mid+.48f*fine+.42f*vane;
      albedo=.92f+.10f*vane+.16f*fine+.04f*mid+.078f*grains;
    }
    height[j*w+i]=top;
    variation.put(i,j,albedo,albedo,albedo);
  }
  for(int j=0;j<h;j++)for(int i=0;i<w;i++){
    float dx=k*(height[j*w+wrap(i-1,w)]-height[j*w+wrap(i+1,w)]);
    float dy=k*(height[wrap(j-1,h)*w+i]-height[wrap(j+1,h)*w+i]);
    float len=sqrtf(dx*dx+dy*dy+1);
    normal.put(i,j,.5f+.5f*dx/len,.5f+.5f*dy/len,.5f+.5f/len);
  }
  variation.save(mode+"-tone",95);
  normal.save(mode+"-n",96);
}
int main(int argc,char** argv){
  covert();
  if(argc>1&&string(argv[1])=="covert")return 0;
  vane(true);vane(false);down();
  field("gular",1024,1024,1.42f);
  field("bill",1024,768,.97f);
  field("scales",768,768,1.27f);
  field("silk",768,1024,1.f);
}

