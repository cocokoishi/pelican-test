// A toroidal 128³ field for erosion of the live volumetric cloud layer.
// Write slices into a 2D atlas so a web browser can decode the whole tile.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <vector>
#include <webp/encode.h>
using namespace std;
constexpr int N=128;

uint32_t mixBits(uint32_t x){
  x^=x>>16; x*=0x7feb352du;
  x^=x>>15; x*=0x846ca68bu;
  return x^(x>>16);
}
float unit(uint32_t n){return float(mixBits(n)>>8)*(1.f/16777216.f);}
float mix(float a,float b,float t){return a+t*(b-a);}
float clamp01(float a){return max(0.f,min(1.f,a));}
float smooth(float a){return a*a*a*(10.f+a*(6.f*a-15.f));}
uint32_t seed(int x,int y,int z,unsigned f) {
  return (((unsigned)x+f)%f)*131027u+(((unsigned)y+f)%f)*6779u+(((unsigned)z+f)%f)*3779u+f*39931u;
}
float noise(float u,float v,float w,int freq){
  u*=freq;v*=freq;w*=freq;
  int x=floorf(u),y=floorf(v),z=floorf(w);
  auto at=[&](int i,int j,int k){return unit(seed(x+i,y+j,z+k,freq));};
  float s=smooth(u-x),t=smooth(v-y),q=smooth(w-z);
  float a=mix(mix(at(0,0,0),at(1,0,0),s),mix(at(0,1,0),at(1,1,0),s),t);
  float b=mix(mix(at(0,0,1),at(1,0,1),s),mix(at(0,1,1),at(1,1,1),s),t);
  return mix(a,b,q);
}
float billow(float x,float y,float z,int f){
  x*=f;y*=f;z*=f;
  int u=floorf(x),v=floorf(y),w=floorf(z);
  x-=u;y-=v;z-=w;
  float l=1.5f;
  for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)for(int k=-1;k<2;k++){
    unsigned a=seed(u+i,v+j,w+k,f);
    float dx=x-i-unit(a),dy=y-j-unit(a+453583u),dz=z-k-unit(a+727434u);
    l=min(l,dx*dx+dy*dy+dz*dz);
  }
  return clamp01(1.f-sqrtf(l)*1.067f);
}
int main(){
  const int width=N*16,height=N*8;
  vector<uint8_t> img(width*height*3);
  #pragma omp parallel for
  for(int k=0;k<N;k++){
    for(int j=0;j<N;j++)for(int i=0;i<N;i++){
      float x=(i+.5f)/N,y=(j+.5f)/N,z=(k+.5f)/N;
      float a=.547f*noise(x,y,z,3)+.287f*noise(x,y,z,6)+.129f*noise(x,y,z,12)+.037f*noise(x,y,z,24);
      float warp=.065f*(a-.5f);
      float u=x+warp+1.f,v=y-warp+1.f,w=z+.94f*warp+1.f;
      float b=billow(u,v,w,4),c=billow(u,v,w,9),d=billow(u,v,w,17),e=billow(u,v,w,36);
      float r=clamp01(.531f+(a-.5f)*1.016f+(b-.465f)*.731f+(c-.471f)*.323f);
      float g=clamp01((c*.499f+d*.327f+e*.174f-.42f)*1.432f+.456f);
      float f=clamp01(.51f+.421f*(e-.481f)+.687f*(d-.473f)+.887f*(noise(x,y,z,22)-.5f));
      int idx=((k%16)*N+i+width*((k/16)*N+j))*3;
      img[idx]=uint8_t(255*r);
      img[idx+1]=uint8_t(255*g);
      img[idx+2]=uint8_t(255*f);
    }
  }
  uint8_t *bytes=nullptr;
  size_t length=WebPEncodeRGB(img.data(),width,height,width*3,96,&bytes);
  FILE *out=fopen("assets/vapour.webp","wb");
  if(!out||!length)return 1;
  fwrite(bytes,length,1,out);
  fclose(out);
  WebPFree(bytes);
  printf("%zu bytes in 128 cubed tile\n",length);
}
