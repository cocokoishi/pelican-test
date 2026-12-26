// g++ -std=c++17 -O3 bake-pbr.cpp -lwebp -ljpeg -o bake-pbr
// Arguments are a Poly Haven file prefix, source size, output stem and
// optionally an alpha JPG. The original pixel dimensions are retained.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <stdexcept>
#include <string>
#include <vector>
#include <jpeglib.h>
#include <webp/encode.h>
using namespace std;
using byte1=uint8_t;
struct Pixel {byte1 r,g,b;};
struct Frame{
 int w,h;
 vector<Pixel> pixels;
 Frame(string path){
   FILE* f=fopen(path.c_str(),"rb");
   if(!f)throw runtime_error(path);
   jpeg_error_mgr errors;
   jpeg_decompress_struct jpg;
   jpg.err=jpeg_std_error(&errors);
   jpeg_create_decompress(&jpg);
   jpeg_stdio_src(&jpg,f);
   jpeg_read_header(&jpg,TRUE);
   jpg.out_color_space=JCS_RGB;
   jpeg_start_decompress(&jpg);
   w=jpg.output_width;
   h=jpg.output_height;
   pixels.resize(w*h);
   while(jpg.output_scanline<jpg.output_height){
    auto p=reinterpret_cast<unsigned char*>(&pixels[jpg.output_scanline*w]);
    jpeg_read_scanlines(&jpg,&p,1);
   }
   jpeg_finish_decompress(&jpg);jpeg_destroy_decompress(&jpg);
   fclose(f);
 }
};
void save(string name,const byte1* pixels,int w,int h,float quality){
  uint8_t* data=nullptr;
  size_t total=WebPEncodeRGBA(pixels,w,h,w*4,quality,&data);
  if(!total)throw runtime_error("WebP encoding failed");
  FILE* f=fopen((name+".webp").c_str(),"wb");
  if(!f)throw runtime_error(name);
  fwrite(data,1,total,f);
  WebPFree(data);fclose(f);
  printf("%s %dx%d %d KiB\n",name.c_str(),w,h,int(total/1024));
}
byte1 channel(float t){return byte1(max(0.f,min(255.f,t+.5f)));}
int main(int argc,char** argv){
 if(argc<4)return 2;
 string base=argv[1],end="_"+string(argv[2])+".jpg",out=argv[3];
 Frame albedo(base+"_diff"+end),normal(base+"_nor_gl"+end),arm(base+"_arm"+end);
 int w=albedo.w,h=albedo.h;
 if(w!=normal.w||w!=arm.w||h!=normal.h||h!=arm.h)throw runtime_error("Texture dimensions");
 vector<byte1> ink(4*w*h,255),tissue(4*w*h,255);
 for(int i=0;i<w*h;i++){
   Pixel rgb=albedo.pixels[i],d=normal.pixels[i],s=arm.pixels[i];
   float ao=powf(.35f+.65f*s.r/255.f,.454545f);
   ink[4*i]=channel(rgb.r*ao);ink[4*i+1]=channel(rgb.g*ao);ink[4*i+2]=channel(rgb.b*ao);
   // Two tangent components and roughness. Z is reconstructed per fragment.
   tissue[4*i]=d.r;tissue[4*i+1]=d.g;tissue[4*i+2]=s.g;
 }
 if(argc>4){
   Frame opacity(argv[4]);
   if(opacity.w!=w||opacity.h!=h)throw runtime_error("Opacity dimensions");
   for(int i=0;i<w*h;i++){
     int q=opacity.pixels[i].r;
     ink[4*i+3]=q<8?0:q>247?255:q;
   }
 }
 save(out+"-c",ink.data(),w,h,91);
 save(out+"-m",tissue.data(),w,h,94);
}

