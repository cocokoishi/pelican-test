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

constexpr int N=1793;
constexpr float ox=-1456,oz=-1632,dx=1.3f;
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

float ceiling[A];
bool clearance(){
  std::fill(ceiling,ceiling+A,680.f);
  FILE *file=std::fopen(".work/fjord/corridor.f32","rb");
  if(!file)return false;
  float p[3];
  while(std::fread(p,sizeof(float),3,file)==3){
    int u=std::round((p[0]-ox)/dx),v=std::round((p[2]-oz)/dx);
    for(int j=max(0,v-67);j<=min(N-1,v+67);j++)for(int i=max(0,u-67);i<=min(N-1,u+67);i++){
      float r=dist(ox+i*dx-p[0],oz+j*dx-p[2]);
      if(r>86.f)continue;
      // The bottom of the chute cuts the exposed granite shelf. Flat
      // rock under the apex supports the piers at the top of each arch.
      float cap=p[1]-48.2f+4.8f*max(.0f,r-24.4f);
      cap+=449.f*ease(61.f,86.f,r);
      ceiling[i+j*N]=min(ceiling[i+j*N],cap);
    }
  }
  std::fclose(file);
  return true;
}

// Plan view of the peninsulas. Each envelope clips a sample of the DEM,
// and its perimeter becomes an irregular escarpment where it hits water.
struct Shelf{float cx,cz,rx,rz,radians,level,range,thickness;int tile;};
constexpr Shelf headlands[]={
  // Departure, illuminated by the first break in the clouds.
  {-93,56,303,143,-.313f,241,94,.423f,2},
  {122,8,111,146,-.82f,186,114,.412f,1},
  {-254,-139,112,154,.772f,156,132,.73f,0},
  {16,-383,163,240,.23f,94,172,.891f,0},
  {-109,-579,127,258,.971f,103,165,.773f,2},
  {195,-393,62,133,-.44f,37,48,.651f,1},
  {221,-581,51,143,.13f,28,73,.773f,2},
  {152,-714,115,167,-.58f,66,147,.627f,0},
  {232,-866,89,106,-.34f,48,122,.783f,2},
  {480,-898,74,141,.48f,73,136,.91f,0},
  {667,-752,189,373,-.241f,83,144,.812f,1},
  {751,-376,166,229,-.027f,45,108,.836f,2},
  {650,-106,261,121,-.935f,62,135,.778f,1},
  {490,109,147,126,.734f,28,84,.718f,2},
  // Distant, sea-cut foothills behind the loop.
  {240,-1282,492,161,.271f,119,251,.813f,1},
  {-183,-1291,327,168,.381f,219,262,.777f,2},
  {-257,-1115,108,145,-.714f,218,184,.528f,0},
  {-401,-813,142,148,.602f,147,149,.572f,0},
  {-543,-971,131,196,.769f,223,219,.559f,1},
  {-681,-1117,185,159,.132f,213,298,.781f,0},
  {-732,-802,128,106,.696f,296,167,.426f,2},
  {-945,-905,213,277,.41f,209,293,.814f,1},
  {-1151,-674,167,349,-.39f,268,305,.721f,0},
  {-828,-533,121,161,-.433f,177,134,.579f,2},
  {-539,-591,160,186,-.281f,153,276,.553f,1},
  {-350,-478,131,102,.391f,59,144,.877f,1},
  {-1051,212,219,262,-.317f,113,196,.817f,0},
  {-225,457,362,154,-.232f,87,192,.918f,1},
  {-613,508,178,123,-.742f,45,103,.727f,2}
};
float cape(float x,float z,float west,int index){
  float h=west;
  float x1=x+24.f*noise(x*.00781f+85.f,z*.00753f)+5.45f*noise(x*.037f,z*.0471f)+1.832f*noise(x*.163f,z*.157f);
  float z1=z+19.f*noise(x*.00971f,z*.00854f+11.f)+6.26f*noise(x*.03462f+11.f,z*.0452f)+1.073f*noise(x*.183f,z*.1387f+13.f);
  int serial=0;
  for(const auto& s:headlands){
    serial++;
    float u=x1-s.cx,v=z1-s.cz;
    if(std::abs(u)>s.rx+s.rz||std::abs(v)>s.rx+s.rz)continue;
    float si=std::sin(s.radians),co=std::cos(s.radians);
    float ax=(co*u-si*v)/s.rx,bz=(si*u+co*v)/s.rz;
    float r2=ax*ax+bz*bz;
    if(r2>1.13f)continue;
    float r=sqrt(r2),rim=ease(1.041f,.316f-.192f*s.thickness,r);
    float m1=x-s.cx,m2=z-s.cz;
    float a=(co*m1-si*m2)/s.rx,b=(si*m1+co*m2)/s.rz;
    float du=379.f+a*221.f+51.f*std::sin(3.64f*serial);
    float dv=379.f+b*208.f+57.f*std::cos(7.46f*serial);
    float elev=s.tile==0?teton.height(du,dv,2880.f,.000945f,1):
               s.tile==1?shuksan.height(dv,du,1369.f,.00107f,1):glacier.height(du,dv,1930.f,.00117f,1);
    float gain=x>160?.643f:.837f;
    float ground=(s.level+s.range*elev*.794f)*gain;
    ground+=4*noise(x1*.021f,z1*.037f);
    float h1=mix(-28.f,ground,rim);

    h=max(h,h1);
  }
  if(h< -18.f)return -23;
  float t=0,w=3.77f+4.22f*ease(67.f,316.f,h),u=x*.0413f+z*.0195f,v=z*.0432f-x*.0163f;
  for(int k=0;k<6;k++){
    float q=1.f-std::abs(noise(u,v));
    t+=w*(q*q-.433f);
    w*=.486f;
    float p=1.713f*u+1.152f*v;
    v=1.762f*v-1.13f*u;
    u=p-41.f;
  }
  float cap=ceiling[index];
  float erosion=.916f*noise(x*.137f,z*.172f);
  float face=h+t+erosion;
  // A soft minimum preserves runoff and slope continuity either side
  // of the route instead of cutting a cylindrical trench.
  float gap=max(.0f,30.f-std::abs(face-cap))/30.f;
  face=min(face,cap)-7.5f*gap*gap;
  face+=ease(12,67,h)*(.27f*t+2.69f*noise(x*.033f,z*.045f));
  float trim=ease(0,112,min(min(x-ox,z-oz),min(ox+(N-1)*dx-x,oz+(N-1)*dx-z)));
  return max(-23.f,min(cap+3.2f,mix(-23,face,trim)));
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

// A nonuniform angle-of-repose bound. Expose cliffs where one broad
// bedrock band reaches the sea, retain weathered shoulders elsewhere.
void coastSlopes(){
  for(int j=0;j<N;j++)for(int i=0;i<N;i++){
    int k=i+j*N;
    float x=ox+i*dx,z=oz+j*dx;
    float main=ease(-.45f,.57f,noise(x*.00471f,z*.00553f)+.451f*noise(x*.0127f,z*.0126f));
    float slope=.867f+1.48f*main;
    slope+=.445f*noise(x*.051f,z*.0443f);
    slope+=.34f*noise(x*.1243f,z*.1131f);
    slope+=.81f*ease(-422.f,-730.f,z)*ease(-159.f,-688.f,x);
    slope+=.37f*ease(163.f,-216.f,x);
    bedrock[k]=std::clamp(slope,.47f,3.76f)*dx;
  }
  for(int it=0;it<3;it++)for(int d:{1,-1}){
    for(int z=d>0?1:N-2;z>0&&z<N-1;z+=d)for(int x=d>0?1:N-2;x>0&&x<N-1;x+=d){
      int k=x+N*z;
      if(ground[k]<=0)continue;
      float g=bedrock[k],step=min(ground[k-d],ground[k-d*N]);
      float diag=min(ground[k-d*N-1],ground[k-d*N+1]);
      float candidate=min(max(0.f,step)+g,max(.0f,diag)+1.41421f*g);
      float diff=max(.0f,.77f-std::abs(ground[k]-candidate));
      ground[k]=min(ground[k],candidate)-.26f*diff*diff;
    }
  }
  for(int k=0;k<A;k++){
    float h=ground[k];
    bedrock[k]=h-2.4f-3.9f*ease(38,143,h);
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
  int droplets=argc>1?std::atoi(argv[1]):2340000;
  if(!clearance())return 3;
  #pragma omp parallel for schedule(static)
  for(int j=0;j<N;j++)for(int i=0;i<N;i++){
    float x=ox+i*dx,z=oz+j*dx;
    float west=x< -289&&x> -1230&&z<550&&z> -562?mountain(x,z):-23.f;
    float height=cape(x,z,west,i+N*j);
    ground[i+N*j]=height;
    bedrock[i+N*j]=height-5.f-3.f*ease(38,143,height);
  }
  std::fprintf(stderr,"Generated relief. Eroding with %d droplets\n",droplets);
  coastSlopes();
  thermal(2);
  rain(droplets);
  thermal(6);
  for(int k=0;k<A;k++)ground[k]=min(ground[k],max(-23.f,ceiling[k]+3.1f));
  std::fprintf(stderr,"Computing accessibility\n");
  float top=0;
  #pragma omp parallel for schedule(static) reduction(max:top)
  for(int j=0;j<N;j++)for(int i=0;i<N;i++){
    const int k=i+N*j;
    top=max(top,ground[k]);
    int level=std::clamp(int(std::round((ground[k]+24.f)*96.f)),0,65535);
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
