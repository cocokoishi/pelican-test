// Build the return fjord from a ridge graph, warped bedrock, sediment
// transport and horizon sweeps. All distances are metres.
#include <algorithm>
#include <array>
#include <vector>
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <random>
#include <webp/encode.h>
using std::max;
using std::min;
using std::sqrt;

constexpr int N=1281;
constexpr float ox=-1240,oz=-572,dx=.9f;
constexpr float pi=3.14159265359f;
constexpr int A=N*N;
float ground[A],bedrock[A],wet[A];
uint8_t pixels[A*3];

struct Ridge{float x,z,h,w;};
const std::vector<std::vector<Ridge>> crests={
  // North wall, with outlying aretes overhanging the water.
  {{-782,-224,36,47},{-738,-184,95,74},{-687,-192,128,83},{-654,-185,95,86},
   {-619,-202,211,103},{-595,-207,169,113},{-547,-211,326,132},
   {-515,-244,231,96},{-473,-237,262,76},{-461,-189,163,86},{-436,-172,46,41}},
  {{-683,-197,121,65},{-689,-155,89,53},{-652,-124,108,45},{-630,-115,39,35}},
  {{-610,-214,181,93},{-595,-176,148,63},{-571,-139,107,46},{-549,-127,45,32}},
  {{-543,-211,299,113},{-528,-193,198,75},{-506,-175,213,63},{-510,-144,102,42},
   {-469,-133,136,46},{-452,-117,42,29}},
  {{-709,-251,80,53},{-647,-281,151,71},{-591,-247,155,91},{-548,-209,313,131}},
  {{-555,-232,241,94},{-531,-307,186,61},{-462,-289,69,46}},
  {{-733,-132,31,26},{-707,-117,23,24}},
  // Lower islands to the south. Leave the central channel open.
  {{-862,67,66,62},{-809,103,153,87},{-738,120,136,103},{-711,84,116,72},
   {-657,80,195,101},{-624,107,278,126},{-591,88,169,85},{-582,51,114,53},
   {-537,68,93,41}},
  {{-764,75,71,61},{-754,31,42,41},{-717,13,83,38},{-677,11,47,29}},
  {{-657,79,194,85},{-623,49,148,57},{-620,17,74,52}},
  {{-812,142,125,119},{-698,182,225,151},{-624,115,261,106}},
  {{-731,205,164,91},{-690,241,327,119},{-614,271,244,137},{-581,214,163,111},
   {-553,212,208,91},{-481,246,89,59}},
  {{-595,247,201,114},{-536,168,103,113},{-484,151,131,68},{-406,123,37,39}},
  // Screen left on the dive.
  {{-965,-25,75,57},{-921,-63,133,68},{-902,-113,72,53},{-884,-178,165,87},
   {-859,-203,108,57},{-884,-236,55,49}},
  {{-987,-177,64,41},{-962,-193,218,73},{-925,-164,102,68},{-886,-175,131,69}},
  {{-899,-184,97,63},{-945,-289,147,55}},
  {{-867,-122,43,36},{-834,-87,39,41},{-829,-58,38,27}}
};
struct Cut{float x,z,r;};
const Cut channel[]={{-823,-243,24},{-827,-154,26},{-791,-109,24},{-737,-69,31},
  {-673,-43,26},{-615,-40,29},{-559,-58,25},{-508,-58,37},{-455,-44,32},{-397,-41,47}};

float unit(float a){return std::clamp(a,0.f,1.f);}
float mix(float a,float b,float t){return a+(b-a)*t;}
float ease(float a,float b,float k){
  float t=unit((k-a)/(b-a));
  return t*t*(3-2*t);
}
float lattice(int x,int z){
  uint32_t k=x*71237U+z*93776717U+1352U;
  k^=k>>16;k*=0x7feb352d;k^=k>>15;k*=0x846ca68b;k^=k>>16;
  return float(k>>8)*(2.f/16777216.f)-1.f;
}
float noise(float x,float z){
  int i=int(std::floor(x)),j=int(std::floor(z));
  float u=x-i,v=z-j;
  u=u*u*(3-2*u);v=v*v*(3-2*v);
  return mix(mix(lattice(i,j),lattice(i+1,j),u),mix(lattice(i,j+1),lattice(i+1,j+1),u),v);
}
float sq(float x){return x*x;}
float dist(float x,float z){return sqrt(x*x+z*z);}
float separation(float x,float z,float x0,float z0,float x1,float z1){
  float a=x1-x0,b=z1-z0;
  return unit(((x-x0)*a+(z-z0)*b)/(a*a+b*b));
}
float bottom(float x,float z){
  float depth=1e4f;
  const Cut* a=channel;
  for(const Cut* b=channel+1;b<channel+std::size(channel);a=b++){
    float t=separation(x,z,a->x,a->z,b->x,b->z);
    float d=dist(x-mix(a->x,b->x,t),z-mix(a->z,b->z,t))-mix(a->r,b->r,t);
    depth=min(depth,d);
  }
  return depth;
}
// Local shape samples from three U.S. terrain mosaics. Only their relief
// is used. Orientation, elevation exaggeration and the waterline are
// chosen for the passage through these fictional islands.
constexpr int tiles=768;
struct Massif{
  float heights[tiles*tiles];
  bool read(const char* path){
    FILE* f=std::fopen(path,"rb");
    if(!f)return false;
    bool ok=std::fread(heights,sizeof(float),tiles*tiles,f)==tiles*tiles;
    std::fclose(f);
    return ok;
  }
  float height(float x,float y,float foot,float scale,float fade)const{
    float mask=min(min(x,y),min(767.f-x,767.f-y));
    if(mask<=0||fade<=0)return -20;
    int i=int(x),j=int(y),k=i+j*tiles;
    float a=mix(heights[k],heights[k+1],x-i);
    float b=mix(heights[k+tiles],heights[k+tiles+1],x-i);
    float z=(mix(a,b,y-j)-foot)*scale;
    return mix(-20,z,fade*ease(0,77,mask));
  }
};
Massif teton,shuksan,glacier;
float mountain(float x,float z){
  float shiftX=11.3f*noise(x*.0147f,z*.0147f)+2.89f*noise(x*.0367f,z*.0467f);
  float shiftZ=9.36f*noise(x*.0154f+53,z*.0176f)+2.91f*noise(x*.0476f,z*.0527f-83);
  float X=x+shiftX,Z=z+shiftZ;
  float h=-1;
  for(const auto & chain:crests){
    Ridge a=chain.front();
    for(size_t j=1;j<chain.size();j++){
      Ridge b=chain[j];
      float t=separation(X,Z,a.x,a.z,b.x,b.z);
      float span=mix(a.w,b.w,t);
      float d2=sq(X-mix(a.x,b.x,t))+sq(Z-mix(a.z,b.z,t));
      if(d2<span*span){
        float v=unit(1.f-sqrt(d2)/span);
        float target=(21+mix(a.h,b.h,t))*v*(.52f+.48f*sqrt(v));
        h=max(h,target);
      }
      a=b;
    }
  }
  float bar=bottom(x+.29f*shiftX,z+.27f*shiftZ);
  float cap=max(-18.f,1.243f*bar+4);
  h-=22.f;
  h*=.298f;
  float m1=ease(1.321f,.534f,dist((x+568)/242.f,(z+306)/202.f));
  float m2=ease(1.337f,.461f,dist((x+674)/278.f,(z-247)/246.f));
  float m3=ease(1.331f,.508f,dist((x+1008)/162.f,(z+125)/235.f));
  h=max(h,teton.height(417+(z+313)/.961f,497-(x+558)/1.238f,2244,.109f,m1));
  h=max(h,shuksan.height(476+(x+653)/1.154f,296+(z-247)/1.162f,895,.097f,m2));
  h=max(h,glacier.height(309+(x+977)/.837f,428+(z+113)/.978f,1362,.128f,m3));
  if(h< -5.7f)return -21.f;
  // Ridged multifractal detail. Slightly exaggerate erosion channels on
  // exposed slopes while keeping broken reefs on the beach.
  float rough=0,carry=.84f;
  float px=(x+shiftX*.33f)*.043f,pz=(z+shiftZ*.36f)*.038f;
  float gain=1;
  for(int i=0;i<7;i++){
    float f=1-std::abs(noise(px,pz));
    float amp=f*f*carry;
    rough+=gain*(amp-.34f);
    carry=unit(.22f+1.89f*amp);
    gain*=.56f;
    float X=1.716f*px+1.16f*pz;
    pz=1.741f*pz-1.173f*px;
    px=X+.68f;
  }
  float weight=1.859f+6.275f*ease(-2,175,h);
  h+=rough*weight+1.55f*noise(x*.161f,z*.13f)+.371f*noise(x*.55f,z*.57f);
  h=mix(-18,h,ease(-12,36,bar));
  h=min(h,cap);
  // Taper into deep water behind the neighbouring ports.
  float front=ease(-289,-403,x)*ease(-561,-483,z)*ease(549,453,z)*ease(-1228,-1151,x);
  return mix(-23,h,front);
}

struct Sample {
  float h,gx,gz;
  int id;
  float u,v;
};
Sample sample(float x,float z){
  int a=int(x),b=int(z),p=a+N*b;
  float u=x-a,v=z-b;
  float l=ground[p],r=ground[p+1],s=ground[p+N],t=ground[p+N+1];
  float m=mix(l,r,u),n=mix(s,t,u);
  return {mix(m,n,v),mix(r-l,t-s,v),n-m,p,u,v};
}
void deposit(const Sample& from,float q){
  int p=from.id;float a=from.u,b=from.v;
  ground[p]+=q*(1-a)*(1-b);
  ground[p+1]+=q*a*(1-b);
  ground[p+N]+=q*(1-a)*b;
  ground[p+N+1]+=q*a*b;
}
void rain(int count){
  std::mt19937 rng(167163U);
  auto start=[&](){return 7+(N-15)*float(rng()>>8)/16777216.f;};
  int brush[41];
  float weight[41],sum=0;
  int size=0;
  for(int k=-2;k<=2;k++)for(int j=-2;j<=2;j++){
    float r=sqrt(float(k*k+j*j));
    if(r>2.415f)continue;
    brush[size]=k*N+j;
    weight[size]=1-r/2.48f;
    sum+=weight[size++];
  }
  for(int i=0;i<size;i++)weight[i]/=sum;
  for(int i=0;i<count;i++){
    float x=start(),z=start();
    Sample here=sample(x,z);
    if(here.h<.2f)continue;
    float vx=0,vz=0,mass=1,speed=.329f,load=0;
    for(int j=0;j<145;j++){
      vx=.347f*vx-.653f*here.gx;
      vz=.347f*vz-.653f*here.gz;
      float l=dist(vx,vz);
      if(l<1.e-5f)break;
      vx/=l;vz/=l;
      x+=vx;z+=vz;
      if(x<5||z<5||x>N-6||z>N-6)break;
      Sample next=sample(x,z);
      float dh=next.h-here.h;
      float capacity=max(-dh,.013f)*speed*mass*1.134f;
      if(dh>0||capacity<load){
        float amount=dh>0?min(load,dh):(load-capacity)*.274f;
        deposit(here,amount);
        load-=amount;
      }else{
        int p=int(x-vx+.5f)+N*int(z-vz+.5f);
        float amount=min((capacity-load)*.163f,-dh*.829f);
        float cut=0;
        for(int k=0;k<size;k++){
          int n=p+brush[k];
          float removed=min(max(0.f,ground[n]-bedrock[n]),weight[k]*amount);
          ground[n]-=removed;
          cut+=removed;
        }
        load+=cut;
      }
      speed=sqrt(std::clamp(sq(speed)-dh*.584f,.047f,12.f));
      wet[here.id]+=mass;
      mass*=.9732f;
      if(next.h<.046f){
        deposit(next,load*.339f);
        break;
      }
      here=next;
    }
  }
}

void thermal(int count){
  int step[]={1,N,-1,-N};
  for(int j=0;j<count;j++){
    int s=j%2==0?1:-1;
    for(int k=N+1;k<A-N-1;k++){
      const int p=s==1?k:A-k-1;
      float h=ground[p];
      if(h<-.3f)continue;
      float steep=.649f+.731f*ease(7,178,h);
      float steepest=0;
      int q=p;
      for(int d:step){
        if(h-ground[p+d]>steepest){
          steepest=h-ground[p+d];
          q=p+d;
        }
      }
      float amount=max(0.f,min(h-bedrock[p],(steepest-steep)*.199f));
      ground[p]-=amount;ground[q]+=amount;
    }
  }
}

float horizon(int x,int z){
  int p=x+z*N;
  float h=ground[p];
  if(h<-.6f)return 1;
  float blocked=0;
  constexpr int directions=16;
  for(int a=0;a<directions;a++){
    float t=2*pi*(a+.193f)/directions,dx1=std::cos(t),dz1=std::sin(t);
    float slope=0;
    for(float r=1.64f;r<307;r=r*1.38f+.41f){
      int u=std::clamp(int(x+dx1*r+.5f),0,N-1),v=std::clamp(int(z+dz1*r+.5f),0,N-1);
      float alt=(ground[u+N*v]-h-.16f)/(r*dx);
      slope=max(slope,alt);
    }
    blocked+=slope/sqrt(1+slope*slope);
  }
  return unit(1.128f-1.317f*blocked/directions);
}
int main(int argc,char **argv){
  if(!(teton.read(".work/dem/teton.f32")&&shuksan.read(".work/dem/shuksan.f32")&&glacier.read(".work/dem/grinnell.f32"))){
    std::fprintf(stderr,"Missing terrain. Run node tools/geology/massifs.mjs first.\n");
    return 2;
  }
  int droplets=argc>1?std::atoi(argv[1]):1420000;
  #pragma omp parallel for schedule(static)
  for(int j=0;j<N;j++)for(int i=0;i<N;i++){
    float x=ox+i*dx,z=oz+j*dx;
    float height=mountain(x,z);
    ground[i+N*j]=height;
    bedrock[i+N*j]=height-5.f-3.f*ease(38,143,height);
  }
  std::fprintf(stderr,"Generated relief. Eroding with %d droplets\n",droplets);
  thermal(2);
  rain(droplets);
  thermal(9);
  std::fprintf(stderr,"Computing accessibility\n");
  float top=0;
  #pragma omp parallel for schedule(static) reduction(max:top)
  for(int j=0;j<N;j++)for(int i=0;i<N;i++){
    const int k=i+N*j;
    top=max(top,ground[k]);
    int level=std::clamp(int(std::round((ground[k]+24.f)*144.f)),0,65535);
    float runoff=0;
    if(i>0&&j>0&&i<N-1&&j<N-1){
      runoff=.2f*(2*wet[k]+wet[k-1]+wet[k+1]+wet[k-N]+wet[k+N]);
    }
    int damp=std::clamp(int(1.896f*std::log(1+runoff)),0,7);
    int ao=int(31*horizon(i,j)+.5f);
    pixels[k*3+0]=level>>8;
    pixels[k*3+1]=level&255;
    pixels[k*3+2]=(ao<<3)|damp;
  }
  uint8_t* data=nullptr;
  size_t length=WebPEncodeLosslessRGB(pixels,N,N,N*3,&data);
  if(!length)return 1;
  FILE* output=std::fopen("assets/terrain/fjord.webp","wb");
  if(!output)return 1;
  std::fwrite(data,1,length,output);
  std::fclose(output);
  WebPFree(data);
  std::fprintf(stderr,"World %dx%d, highest %.2f m. %zu KiB\n",N,N,top,length/1024);
}
