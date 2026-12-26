// Surface nets for four original, wind-cut sandstone formations.
// Build at authoring time only. Metres, right-handed, with the road
// along +X. The second stage in bake-canyon.mjs generates the LODs.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <limits>
#include <stdexcept>
#include <vector>

using std::max;
using std::min;
using std::abs;
using u32 = std::uint32_t;
using u64 = std::uint64_t;
struct Point {
  float x, y, z;
  Point operator+(Point b) const { return {x + b.x, y + b.y, z + b.z}; }
  Point operator-(Point b) const { return {x - b.x, y - b.y, z - b.z}; }
  Point operator*(float w) const { return {x * w, y * w, z * w}; }
  float dot(Point b) const { return x * b.x + y * b.y + z * b.z; }
  Point normalized() const { return *this * (1 / sqrtf(max(1e-18f, dot(*this)))); }
  Point cross(Point b) const { return {y*b.z - z*b.y, z*b.x - x*b.z, x*b.y - y*b.x}; }
};
float unit(float a) { return std::clamp(a, 0.f, 1.f); }
float curve(float a) { return a * a * (3 - 2 * a); }
float mix(float a, float b, float f) { return a + f * (b - a); }
float hash(u32 a) {
  a ^= a >> 16;
  a *= 0x7feb352du;
  a ^= a >> 15;
  a *= 0x846ca68bu;
  a ^= a >> 16;
  return float(a >> 8) * (2.f / 16777216) - 1.f;
}
float noise(float x, float y, float z) {
  const int i = int(floorf(x)), j = int(floorf(y)), k = int(floorf(z));
  const float u = curve(x-i), v = curve(y-j), w = curve(z-k);
  const u32 a = 1361, b = 2753, c = 263087;
  const u32 t = i*a + j*b + k*c;
  const auto row = [&](u32 s){return mix(hash(s),hash(s+a),u);};
  return mix(mix(row(t),row(t+b),v), mix(row(t+c),row(t+c+b),v),w);
}
float soft(float a, float b, float r) {
  const float h = max(r - abs(a - b), 0.f);
  return min(a,b) - h*h*(.25f/r);
}
float shell(Point p, Point c, Point h, float r) {
  p = p-c;
  p = {abs(p.x)-h.x+r, abs(p.y)-h.y+r, abs(p.z)-h.z+r};
  const float inner = min(0.f,max(max(p.x,p.y),p.z));
  Point t{max(p.x,0.f),max(p.y,0.f),max(p.z,0.f)};
  return sqrtf(t.dot(t)) + inner - r;
}
float pillar(Point p, float x, float z, float top, float base, float radius, float skew) {
  const float v = unit((p.y-base)/(top-base));
  const float u = p.x-x+.06f*(top-p.y);
  const float w = p.z-z-skew*(top-p.y);
  const float r = radius*(1.04f + .32f*(1-v) - .15f*curve(unit((v-.43f)*2.f)));
  const float dx = sqrtf(u*u + w*w*.756f) - r;
  const float dy = max(base - p.y, p.y - top);
  return -soft(-dx,-dy,radius*.39f);
}
float stone(Point p, int id) {
  float s = id*33.397f;
  const float X=p.x+s, Y=p.y-s, Z=p.z+s;
  // Grain-scale weathering is shaded from triplanar surface maps later.
  // This field cuts real ledges, joints, recesses and the major silhouette.
  float bench = p.y+.133f*p.z-.048f*p.x+.43f*noise(.09f*X,.03f*Y,.099f*Z);
  float shelf = noise(.029f*X,bench*.393f,.033f*Z);
  float joint = abs(noise(.154f*X,.018f*Y,.139f*Z));
  float fines = noise(.42f*X, .33f*Y, .42f*Z);
  Point q = p + Point{
     1.27f*noise(.078f*X,.021f*Y,.071f*Z) +.44f*noise(.21f*X,.041f*Y,.26f*Z),
      .81f*noise(.05f*X,.039f*Y,.057f*Z) -.068f*p.z+.021f*p.x,
     1.064f*noise(.061f*X,.036f*Y,.085f*Z+9) +.497f*noise(.19f*X,.059f*Y,.22f*Z+22)};
  float f;
  if (id < 2) {
    if (id==0) {
      // A high buttressed fin. The wall is thinner at the crown and
      // a second, much smaller window opens high in its western horn.
      q.x += 1.79f*sinf(.151f*q.z+.017f*q.y);
      const float skew = .087f*max(0.f,22-q.y);
      f = shell(q,{-.7f,6,17.41f},{7.17f+skew,19,11.73f+skew},5.07f);
      f = soft(f,shell(q,{.95f,8,-18.76f},{6.51f+skew,21,10.97f+skew},4.72f),4.754f);
      f = soft(f,shell(q,{.084f,18.59f,.4f},{5.29f,6.52f,20.f},4.44f),5.27f);
      f = soft(f,shell(q,{-2.6f,10.8f,-22.71f},{4.99f+skew*.7f,20.69f,4.52f},2.86f),2.51f);
      f = soft(f,pillar(q,-3.6f,17.6f,29.91f,-12.f,3.29f,.067f),1.762f);
      f = soft(f,pillar(q,3.2f,-12.2f,27.433f,-12.f,2.38f,-.018f),1.86f);
      f = soft(f,pillar(q,3.33f,28.58f,16.62f,-12.f,3.46f,-.087f),2.7f);
      const float dz=q.z+19.417f-q.x*.096f, dy=q.y-19.78f;
      f = -soft(-f,sqrtf(dz*dz+.376f*dy*dy)-2.771f-.12f*q.x,.976f);
    } else {
      // Slender double horn on a lower, asymmetric plinth.
      q.x += .073f*q.y-.019f*q.z;
      f = pillar(q,.388f,-14.1f,24.7f,-12.f,4.981f,-.08f);
      f = soft(f,pillar(q,-2.17f,12.937f,20.934f,-12,4.792f,.047f),2.54f);
      f = soft(f,shell(q,{-.88f,17.8f,-1.17f},{2.98f,4.327f,14.82f},2.877f),3.786f);
      f = soft(f,pillar(q,1.176f,-13.09f,26.57f,-11.f,2.173f,-.091f),1.281f);
      f = soft(f,pillar(q,2.68f,-19.19f,15.421f,-11.f,2.381f,-.097f),1.782f);
      f = soft(f,shell(q,{.36f,-3.181f,-14.f},{9.46f,10.29f,11.876f},5.13f),2.923f);
      f = soft(f,shell(q,{-.51f,-4.489f,13.3f},{8.93f,11.78f,13.518f},6.357f),3.04f);
      f = soft(f,pillar(q,-3.27f,21.3f,11.159f,-12,3.16f,.024f),1.67f);
    }
    const float dz = q.z + (id==0?.96f:-.844f)*sinf(q.y*.223f) + .031f*q.x;
    const float dy = max(q.y-(id==0?6.523f:5.184f),0.f);
    const float opening = sqrtf(dz*dz + .924f*dy*dy) - (id==0?12.156f:11.81f) - .023f*q.x*q.x;
    f = -soft(-f,opening,1.647f);
  } else if (id==2) {
    // The talus fan ends below three vertical chimneys and a freestanding toe.
    const float slope= .573f*max(0.f,13-q.y);
    f=shell(q,{.31f,8,0},{10.24f+slope,20.7f,14.336f+slope},4.48f);
    f=soft(f,shell(q,{-2.12f,18.027f,4.37f},{8.27f,20.671f,9.038f},2.781f),3.656f);
    f=soft(f,shell(q,{-4.376f,26.82f,6.07f},{5.021f,17.263f,6.222f},2.564f),1.739f);
    f=soft(f,shell(q,{5.746f,14.73f,5.611f},{3.132f,20.67f,4.109f},1.732f),2.339f);
    f=soft(f,pillar(q,-1.87f,-13.03f,38.62f,-9,3.116f,.077f),2.776f);
    f=soft(f,pillar(q,-8.33f,-11.16f,33.736f,-9,2.868f,.031f),1.767f);
    f=soft(f,pillar(q,9.57f,13.44f,26.617f,-9,2.77f,.06f),1.826f);
    f=soft(f,pillar(q,12.58f,-7.8f,17.826f,-9,3.42f,-.081f),2.017f);
  } else {
    // Capped hoodoos. The cap rock undercuts the vertical beds.
    const float k=.233f*max(0.f,11-q.y);
    f=shell(q,{0,.43f,.38f},{4.89f+k,12.43f,7.16f+k},3.15f);
    f=soft(f,pillar(q,-.923f,3.1f,27.92f,-9,2.786f,.05f),2.762f);
    f=soft(f,shell(q,{-.611f,26.31f,3.439f},{3.68f,2.551f,4.058f},2.083f),1.204f);
    f=soft(f,pillar(q,1.86f,-4.65f,20.712f,-10,2.12f,-.044f),2.893f);
    f=soft(f,shell(q,{1.48f,19.34f,-4.611f},{3.171f,1.774f,2.953f},1.298f),1.066f);
    f=soft(f,pillar(q,-4.64f,-2.71f,14.329f,-9,1.788f,.013f),1.227f);
    f=soft(f,pillar(q,3.813f,7.85f,13.74f,-9,2.441f,-.087f),1.806f);
  }
  const float scale = (id==3?.616f:1.f);
  f += scale*(.627f*shelf + .282f*noise(.09f*X,1.34f*bench,.086f*Z)+ .822f*curve(unit(1-joint*6.58f))
      + .361f*fines + .181f*noise(.842f*X,1.382f*Y,.893f*Z)
      +.087f*noise(1.669f*X,1.871f*Y,1.872f*Z));
  if(id<2) {
    // Absolute clearance even on a heavily undercut wall, independent of the noise seed.
    const float t = max(p.y-6.f,0.f);
    f=-soft(-f,sqrtf(p.z*p.z+t*t)-9.123f,1.263f);
  }
  return f;
}

struct Grid {
  float d;
  Point base;
  int nx,ny,nz;
  std::vector<float> field;
  Grid(int id,float dt):d(dt) {
    const Point extents[]={{18,36,38},{14,32,31},{31,49,34},{14,33,17}};
    auto b=extents[id];
    base={-b.x,-17,-b.z};
    nx=1+int(ceilf(2*b.x/d));
    ny=1+int(ceilf((b.y+17)/d));
    nz=1+int(ceilf(2*b.z/d));
    field.resize(nx*ny*nz);
    for (int z=0;z<nz;++z) for(int y=0;y<ny;++y) for(int x=0;x<nx;++x) {
      float f=stone(point(x,y,z),id);
      if(f<0 && (x<1||y<1||z<1||x>nx-2||y>ny-2||z>nz-2))
        throw std::runtime_error("Out of domain");
      field[at(x,y,z)]=f;
    }
  }
  int at(int x,int y,int z) const {return x+nx*(y+ny*z);}
  Point point(int x,int y,int z) const {return base+Point{float(x),float(y),float(z)}*d;}
  float sample(Point p) const {
    Point q=(p-base)*(1/d);
    const int i=int(floorf(q.x)),j=int(floorf(q.y)),k=int(floorf(q.z));
    if(i<0||j<0||k<0||i>=nx-1||j>=ny-1||k>=nz-1) return 20;
    const int t=at(i,j,k);
    const float u=q.x-i, v=q.y-j, w=q.z-k;
    auto row=[&](int a) {return mix(field[a],field[a+1],u);};
    auto plane=[&](int a){return mix(row(a),row(a+nx),v);};
    return mix(plane(t),plane(t+nx*ny),w);
  }
  Point normal(Point p, float e) const {
    const Point x{e,0,0},y{0,e,0},z{0,0,e};
    return Point{sample(p+x)-sample(p-x),sample(p+y)-sample(p-y),sample(p+z)-sample(p-z)}.normalized();
  }
  // Integrate visibility of the hemisphere above each vertex. The range
  // reaches across the windows so undercuts stay legible in open shade.
  float cavities(Point p, Point n) const {
    Point t=n.cross(abs(n.y)<.766f?Point{0,1,0}:Point{1,0,0}).normalized();
    Point b=n.cross(t);
    float value=0;
    for(int i=0;i<14;++i) {
      float r2=(i+.5f)/14;
      float a=2.3999632f*i;
      Point v=n*sqrtf(1-r2)+(t*cosf(a)+b*sinf(a))*sqrtf(r2);
      float occ=0;
      for(float at=.251f;at<17.f;at*=1.572f) {
        const float dist=sample(p+v*at+n*.04f);
        occ=max(occ,unit(.439f-dist/(at*.602f))*(1-at*.0241f));
        if(occ>.92f) break;
      }
      value+=1-occ;
    }
    return value/14;
  }

  void extract() const {
    struct Vertex {
      Point p,n;
      float ao,sediment;
    };
    std::vector<Vertex> vertices;
    std::vector<u32> faces;
    std::vector<int> cells(field.size(),-1);
    const int stride[3]={1,nx,nx*ny};
    const Point edge[3]={{d,0,0},{0,d,0},{0,0,d}};
    for(int z=0;z<nz-1;++z) for(int y=0;y<ny-1;++y) for(int x=0;x<nx-1;++x){
      int k=at(x,y,z);
      float v[8];
      int mask=0;
      for(int i=0;i<8;++i){
        v[i]=field[k+(i&1)+((i>>1)&1)*nx+((i>>2)&1)*nx*ny];
        if(v[i]<0) mask|=1<<i;
      }
      if(mask==0||mask==255)continue;
      int count=0;
      Point sum{};
      for(int i=0;i<8;++i) {
        Point a=edge[0]*float(i&1)+edge[1]*float((i>>1)&1)+edge[2]*float((i>>2)&1);
        for(int j=0;j<3;++j) {
          if(i&(1<<j)) continue;
          int other=i|(1<<j);
          if((v[i]<0)==(v[other]<0)) continue;
          sum=sum+a+edge[j]*(v[i]/(v[i]-v[other]));
          ++count;
        }
      }
      auto p=point(x,y,z)+sum*(1.f/count);
      Point n=(normal(p,d*.917f)*.672f+normal(p,d*1.814f)*.328f).normalized();
      float ao=cavities(p,n);
      float deep=unit(.497f+.261f*noise(.117f*p.x,.105f*p.y,.102f*p.z)
                    +.219f*noise(.299f*p.x,.127f*p.y,.317f*p.z)
                    +.231f*noise(.021f*p.x,p.y*.146f,.023f*p.z));
      cells[k]=int(vertices.size());
      vertices.push_back({p,n,ao,deep});
      for(int j=0;j<3;++j) {
        if((v[0]<0)==(v[1<<j]<0))continue;
        int u=stride[(j+1)%3],w=stride[(j+2)%3];
        if(v[0]>=0) std::swap(u,w);
        u32 a=cells[k],b=cells[k-u],c=cells[k-u-w],e=cells[k-w];
        if(max(max(a,b),max(c,e))>=vertices.size()) throw std::runtime_error("Broken surface net");
        Point r=vertices[a].p-vertices[c].p;
        Point h=vertices[b].p-vertices[e].p;
        if(r.dot(r)<h.dot(h))faces.insert(faces.end(),{a,b,c,a,c,e});
        else faces.insert(faces.end(),{b,c,e,b,e,a});
      }
    }
    u32 sizes[]={u32(vertices.size()),u32(faces.size())};
    static_assert(sizeof(Vertex)==8*sizeof(float));
    fwrite(sizes,sizeof(u32),2,stdout);
    fwrite(vertices.data(),sizeof(Vertex),vertices.size(),stdout);
    fwrite(faces.data(),sizeof(u32),faces.size(),stdout);
    if (ferror(stdout)) throw std::runtime_error("Could not write mesh");
  }
};
int main(int argc,char **argv) {
  if(argc!=3)return 1;
  int index=std::atoi(argv[1]);
  float step=std::atof(argv[2]);
  if(index<0||index>3||step<.1f||step>1.f)return 2;
  Grid(index,step).extract();
}

