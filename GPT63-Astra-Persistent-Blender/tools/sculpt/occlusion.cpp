// Optional native path for Blender's diffuse visibility bake. Keep the
// sample pattern, origin offset, nearest blocker and falloff in agreement
// with the portable mathutils implementation.
#include <embree4/rtcore.h>
#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <cstring>
#include <vector>

struct Vec {
    float x, y, z;
    Vec operator*(float a) const { return {a*x, a*y, a*z}; }
    Vec operator+(Vec q) const { return {x+q.x, y+q.y, z+q.z}; }
    Vec cross(Vec q) const { return {y*q.z-z*q.y, z*q.x-x*q.z, x*q.y-y*q.x}; }
};

struct Station { Vec p, n, tangent; float shift; };
static_assert(sizeof(Station)==10*sizeof(float));

struct Sky {
    RTCDevice device;
    RTCScene scene;
    std::vector<Vec> directions;
};

extern "C" void free_visibility_scene(Sky* sky) {
    if (!sky) return;
    if (sky->scene) rtcReleaseScene(sky->scene);
    if (sky->device) rtcReleaseDevice(sky->device);
    delete sky;
}
extern "C" Sky* create_visibility_scene(const Station* cloud, const uint32_t* triangles, int vertices, int faces, int samples){
    Sky* sky=new Sky{};
    sky->device=rtcNewDevice("threads=2");
    if (!sky->device) { free_visibility_scene(sky); return nullptr; }
    sky->scene=rtcNewScene(sky->device);
    RTCGeometry obj=rtcNewGeometry(sky->device,RTC_GEOMETRY_TYPE_TRIANGLE);
    Vec* p=static_cast<Vec*>(rtcSetNewGeometryBuffer(obj,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,sizeof(Vec),vertices));
    void* ix=rtcSetNewGeometryBuffer(obj,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,3*sizeof(uint32_t),faces);
    if (!p || !ix) {
        rtcReleaseGeometry(obj);free_visibility_scene(sky);return nullptr;
    }
    for (int i=0;i<vertices;++i) p[i]=cloud[i].p;
    std::memcpy(ix,triangles,3*faces*sizeof(uint32_t));
    rtcCommitGeometry(obj);
    rtcAttachGeometry(sky->scene,obj);
    rtcReleaseGeometry(obj);
    rtcCommitScene(sky->scene);
    if (rtcGetDeviceError(sky->device)!=RTC_ERROR_NONE) { free_visibility_scene(sky); return nullptr; }
    sky->directions.reserve(samples);
    for (int j=0;j<samples;++j) {
        double a=j*2.39996323,d=(j+.5)/samples,r=std::sqrt(d);
        sky->directions.push_back({float(r*std::cos(a)),float(r*std::sin(a)),float(std::sqrt(1-d))});
    }
    return sky;
}
extern "C" int bake_range(const Sky* sky, const Station* cloud, float* output, int begin, int end){
    constexpr float distance=.49f;
    #pragma omp parallel for num_threads(2) schedule(dynamic,96)
    for (int i=begin;i<end;++i) {
        const auto& v=cloud[i];
        Vec p=v.p+v.n*.0012f;
        Vec b=v.n.cross(v.tangent);
        const float cs=std::cos(v.shift),sn=std::sin(v.shift);
        Vec U=v.tangent*cs+b*sn,V=v.tangent*(-sn)+b*cs;
        double weighted=0;
        RTCRayHit cast{};
        auto& r=cast.ray;
        r.org_x=p.x;r.org_y=p.y;r.org_z=p.z;
        r.mask=0xffffffff;
        for (auto s: sky->directions) {
            Vec d=U*s.x+V*s.y+v.n*s.z;
            r.dir_x=d.x;r.dir_y=d.y;r.dir_z=d.z;
            r.tfar=distance;
            cast.hit.geomID=RTC_INVALID_GEOMETRY_ID;
            rtcIntersect1(sky->scene,&cast);
            if(cast.hit.geomID!=RTC_INVALID_GEOMETRY_ID)
                weighted+=1.-std::sqrt(std::max(0.f,r.tfar/distance));
        }
        output[i]=float(std::clamp(1.-weighted/sky->directions.size(),.12,1.));
    }
    return int(rtcGetDeviceError(sky->device));
}
