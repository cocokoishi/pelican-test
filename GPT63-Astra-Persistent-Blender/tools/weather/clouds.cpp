// Offline light transport for the cumulus banks in VERTIGO.
// Build with g++ -std=c++17 -O3 -ffast-math -fopenmp clouds.cpp -lwebp -o clouds
// Output RGB contains two slant light passes and skylight. A is coverage.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <vector>
#include <cstdio>
#include <string>
#include <cstdlib>
#include <webp/encode.h>
using std::min;
using std::max;
using std::vector;
using byte=unsigned char;
static uint32_t state;
float random01(){
  state=1664525u*state+1013904223u;
  return float(state>>8)*(1.f/16777216.f);
}
float randomIn(float a,float b){return a+(b-a)*random01();}
float sq(float t){return t*t;}
float mix(float a,float b,float f){return a+f*(b-a);}
float sat(float t){return min(1.f,max(0.f,t));}
float sc(float f){return f*f*(3.f-2.f*f);}
float smooth(float a,float b,float v){return sc(sat((v-a)/(b-a)));}
float noise[64*64*64];
int ix(int i,int j,int k){return (i&63)+((j&63)<<6)+((k&63)<<12);}
float n(float x,float y,float z){
  int i=floorf(x),j=floorf(y),k=floorf(z);
  float u=sc(x-i), v=sc(y-j), w=sc(z-k);
  return mix(mix(mix(noise[ix(i,j,k)],noise[ix(i+1,j,k)],u),
                 mix(noise[ix(i,j+1,k)],noise[ix(i+1,j+1,k)],u),v),
             mix(mix(noise[ix(i,j,k+1)],noise[ix(i+1,j,k+1)],u),
                 mix(noise[ix(i,j+1,k+1)],noise[ix(i+1,j+1,k+1)],u),v),w);
}
struct bubble{float x,y,z,r;};
vector<bubble> lobes;
void stack(float x,float y,float z,float r, int children) {
  lobes.push_back({x,y,z,r});
  for(int i=0;i<children;i++){
    float a=randomIn(0,6.283f), b=randomIn(-.5f,1.3f);
    float d=r*randomIn(.53f,1.02f);
    lobes.push_back({x+sinf(a)*cosf(b)*d, y+sinf(b)*d, z+cosf(a)*cosf(b)*d,
      r*randomIn(.24f,.52f)});
  }
}
float smin(float a,float b,float k){
  float h=max(k-fabsf(a-b),0.f);
  return min(a,b)-h*h*.25f/k;
}
float sampleCloud(float x,float y,float z,const vector<bubble> &local) {
  float a=x+1.7f,b=y+.6f,c=z+3.1f;
  float m=n(a*2.2f,b*2.2f,c*2.2f);
  float h=n(b*2.2f,a*2.2f,c*2.2f);
  float l=n(c*2.2f,a*2.2f,b*2.2f);
  float u=x+.105f*m+.033f*n(8*a,8*b,8*c);
  float v=y+.081f*h+.029f*n(8*b,8*c,8*a);
  float w=z+.086f*l+.031f*n(8*c,8*a,8*b);
  float d=2.f;
  for (auto &p:local) {
    float dx=fabsf(u-p.x),dy=fabsf(v-p.y);
    if(dx>p.r+.16f || dy>p.r+.16f) continue;
    d=smin(d,sqrtf(dx*dx+dy*dy+sq(w-p.z))-p.r,.063f);
  }
  if(d>.13f)return 0;
  float bottom=y+.034f*n(a*5,c*5,b*5)+.024f*m+.025f;
  d=-smin(-d,bottom,.06f);
  if(d>.13f)return 0;
  if(d<-.13f)return 1;
  float f=0, amp=.062f,freq=6.2f;
  // Turbulent advection and erosion across seven scales.
  for(int i=0;i<7;i++){
    float s=n((u+1.3f)*freq,(v-.6f)*freq,(w+3.3f)*freq);
    f+=amp*(fabsf(s-.04f)*1.48f-.56f);
    u+=amp*s*.41f;
    v-=amp*s*.36f;
    w+=amp*s*.33f;
    freq*=2.06f;
    amp*=.59f;
  }
  return smooth(.037f,-.094f,d+f);
}
void paint(int seed) {
  state=uint32_t(seed*41317+18978);
  for(float &v:noise)v=randomIn(-1,1);
  lobes.clear();
  int family=seed%4;
  for(int i=-4;i<=4;i++){
    float r=randomIn(.115f,.21f)*(.99f-.22f*fabsf(float(i)/4));
    stack(i*.171f, r*randomIn(.18f,.6f),randomIn(-.13f,.1f),r,4);
  }
  if(family==0) {
    stack(-.1f,.32f,0,.328f,9);
    stack(.26f,.26f,.067f,.252f,8);
    stack(-.38f,.16f,.12f,.189f,6);
    stack(-.24f,.625f,-.05f,.284f,10);
    stack(.01f,.76f,.025f,.218f,9);
    stack(-.07f,.99f,.01f,.138f,7);
  } else if(family==1){
    stack(.012f,.252f,0,.317f,13);
    stack(.38f,.198f,-.03f,.267f,9);
    stack(-.36f,.16f,.123f,.22f,10);
    stack(.23f,.45f,-.042f,.235f,10);
  } else if(family==2){
    for(int i=-2;i<=2;i++){
      float r=randomIn(.104f,.241f);
      stack(i*.252f,r*.86f,randomIn(-.2f,.2f),r,6);
    }
  } else {
    stack(.19f,.27f,-.01f,.284f,12);
    stack(.42f,.32f,.026f,.204f,8);
    stack(-.42f,.247f,.123f,.22f,10);
    stack(.23f,.544f,.075f,.244f,8);
    stack(.464f,.598f,.082f,.138f,6);
  }
}
void save(const vector<byte>&img,int W,int H,const char *name,float quality){
  byte *encoded=nullptr;
  size_t sz=WebPEncodeRGBA(img.data(),W,H,W*4,quality,&encoded);
  FILE *f=fopen(name,"wb");
  if(!sz||!f){perror("cloud");exit(1);}
  fwrite(encoded,1,sz,f);
  fclose(f);
  WebPFree(encoded);
  printf("%s %d x %d  %.1f KB\n",name,W,H,double(sz)*.001);
}
int main(int argc,char **argv){
  if(argc<4){fprintf(stderr,"clouds <seed> <width> <output.webp> [preview.webp]\n");return 1;}
  int seed=atoi(argv[1]),W=atoi(argv[2]);
  paint(seed);
  float span=2.36f,step=span/W;
  int H=2*int((seed%4==0?1.67:seed%4==2?.98:1.34)*.5f/step), D=W*3/5;
  int area=W*D;
  // Only the current and previous light slices are needed. Integrate the
  // camera ray after finishing each horizontal slice. Memory stays O(W²).
  vector<float> a(area),b(area),c(area),aa(area),bb(area),cc(area);
  vector<byte> out(W*H*4),proof(W*H*4);
  // A long CPU bake may be interrupted. Resume only the same seed and size.
  const std::string file=std::string(argv[3])+"."+std::to_string(W)+"-"+std::to_string(seed)+".partial";
  int startY=H-1;
  if(FILE *f=fopen(file.c_str(),"rb")){
    bool ok=fread(&startY,sizeof(int),1,f)==1;
    for(auto &field:{&a,&b,&c}) ok&=fread(field->data(),4,area,f)==size_t(area);
    for(auto &img:{&out,&proof}) ok&=fread(img->data(),4,W*H,f)==size_t(W*H);
    fclose(f);
    if(!ok || startY<0 || startY>=H) return 2;
    printf("resuming at layer %d\n",startY);fflush(stdout);
  }
  // Conservative 32³ brick broad phase. Keep lobe order for smooth union.
  int nx=(W+31)/32,nz=(D+31)/32,ny=(H+31)/32;
  vector<vector<bubble>> grid(nx*ny*nz);
  for(int k=0;k<nz;k++)for(int j=0;j<ny;j++)for(int i=0;i<nx;i++){
    float px=(i*32+16-W/2)*step,py=(j*32+16)*step-.23f,pz=(k*32+16-D/2)*step;
    for(auto &l:lobes){
      float delta=sq(max(0.f,fabsf(px-l.x)-16*step-.14f))+
        sq(max(0.f,fabsf(py-l.y)-16*step-.12f))+sq(max(0.f,fabsf(pz-l.z)-16*step-.12f));
      if(delta<sq(l.r+.17f)) grid[i+nx*(j+ny*k)].push_back(l);
    }
  }
  for(int y=startY;y>=0;y--){
    float height=step*y-.23f;
    auto bilinear=[W](const vector<float>&v,int i,float fx,float fz){
      return mix(mix(v[i],v[i+1],fx),mix(v[i+W],v[i+W+1],fx),fz);
    };
    #pragma omp parallel for schedule(static)
    for(int z=2;z<D-2;z++)for(int x=2;x<W-2;x++){
      int i=x+z*W;
      const auto &local=grid[(x>>5)+nx*((y>>5)+ny*(z>>5))];
      float r=local.empty()?0:sampleCloud((x-W/2)*step,height,(z-D/2)*step,local);
      float optical=r*step*54.f;
      aa[i]=bilinear(a,i-2,.78f,.61f)+optical*1.69f;
      bb[i]=bilinear(b,i+1-W,.23f,.18f)+optical*1.78f;
      cc[i]=mix(c[i],.25f*(c[i-1]+c[i+1]+c[i-W]+c[i+W]),.68f)+optical;
    }
    #pragma omp parallel for schedule(static)
    for(int x=0;x<W;x++){
      float T=1,fa=0,fb=0,fc=0;
      for(int z=D-1;z>=0 && T>.001f;z--){
        int i=x+z*W;
        float alpha=cc[i]-mix(c[i],.25f*(c[max(i-1,0)]+c[min(i+1,area-1)]+c[max(i-W,0)]+c[min(i+W,area-1)]),.68f);
        if(alpha<.00001f)continue;
        float d=T*(1-expf(-alpha));
        auto light=[](float t){
          return .52f*expf(-t*.78f)+.31f*expf(-t*.16f)+.17f*expf(-t*.046f);
        };
        fa+=d*light(aa[i]);
        fb+=d*light(bb[i]);
        fc+=d*(.70f*expf(-cc[i]*.17f)+.30f*sat(.15f+height*1.35f));
        T-=d;
      }
      float cov=1-T,inv=1/max(.00001f,cov);
      auto q=[](float f){return byte(sat(f)*255+.5f);};
      int k=(x+(H-1-y)*W)*4;
      out[k]=q(fa*inv);out[k+1]=q(fb*inv);out[k+2]=q(fc*inv);out[k+3]=q(cov);
      float v=sat((fa*.63f+fc*.42f)*inv);
      proof[k]=q(mix(.19f,.40f+.75f*v,cov));
      proof[k+1]=q(mix(.61f,.55f+.52f*v,cov));
      proof[k+2]=q(mix(.85f,.76f+.21f*v,cov));
      proof[k+3]=255;
    }
    a.swap(aa);b.swap(bb);c.swap(cc);
    if(y>0 && (y%64)==0){
      std::string partial=file+".tmp";
      FILE *f=fopen(partial.c_str(),"wb");
      int cursor=y-1;
      if(!f) return 3;
      bool ok=fwrite(&cursor,sizeof(int),1,f)==1;
      for(auto &field:{&a,&b,&c}) ok&=fwrite(field->data(),4,area,f)==size_t(area);
      for(auto &img:{&out,&proof}) ok&=fwrite(img->data(),4,W*H,f)==size_t(W*H);
      if(fclose(f)||!ok||rename(partial.c_str(),file.c_str())) return 4;
      printf("%d: %d of %d layers remaining\n",seed,y,H);fflush(stdout);
    }
  }
  int border=0;
  for(int i=0;i<W*H;i++)
    if(i/W<2 || i/W>=H-2 || i%W<2 || i%W>=W-2)
      border=max(border,int(out[4*i+3]));
  printf("border coverage max %d\n",border);
  save(out,W,H,argv[3],93);
  if(argc>4)save(proof,W,H,argv[4],90);
  remove(file.c_str());
}
