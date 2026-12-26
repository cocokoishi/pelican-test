// Encode a Radiance panorama as a logarithmic RGB texture, retaining high
// intensities for reflections. Requires libjpeg. Input must be -Y +X RGBE.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <stdexcept>
#include <string>
#include <vector>
#include <jpeglib.h>
using byte = uint8_t;
struct Pixel {
  float r, g, b;
  float y() const {return .213*r+.715*g+.072*b;}
  Pixel operator*(float a) const { return {r*a,g*a,b*a}; }
  Pixel operator+(Pixel a) const {return {r+a.r,g+a.g,b+a.b};}
};
void saveJPG(const char* path,const byte* data,int w,int h,int quality) {
  FILE* f=fopen(path,"wb");
  if (!f)throw std::runtime_error("cannot write");
  jpeg_compress_struct jpg{}; jpeg_error_mgr err{};
  jpg.err=jpeg_std_error(&err); jpeg_create_compress(&jpg);
  jpeg_stdio_dest(&jpg,f);jpg.image_width=w;jpg.image_height=h;
  jpg.input_components=3;jpg.in_color_space=JCS_RGB;
  jpeg_set_defaults(&jpg);
  for(int c=0;c<3;c++)jpg.comp_info[c].h_samp_factor=jpg.comp_info[c].v_samp_factor=1;
  jpg.optimize_coding=TRUE;
  jpeg_set_quality(&jpg,quality,TRUE);
  jpeg_start_compress(&jpg,TRUE);
  for(int j=0;j<h;j++) {
    JSAMPROW row=const_cast<byte*>(data+j*w*3);jpeg_write_scanlines(&jpg,&row,1);
  }
  jpeg_finish_compress(&jpg);jpeg_destroy_compress(&jpg);fclose(f);
}
std::vector<Pixel> radiance(const char* path, int& w,int& h){
  FILE* f=fopen(path,"rb");
  if(!f)throw std::runtime_error("no source");
  char header[512];
  while(fgets(header,512,f))if(sscanf(header,"-Y %d +X %d",&h,&w)==2)break;
  if(w<=0||h<=0||w>16384||w!=h*2)throw std::runtime_error("bad geometry");
  std::vector<Pixel> img(w*h);
  std::vector<byte> scan(4*w);
  for(int j=0;j<h;j++){
    byte hd[4];
    if(fread(hd,1,4,f)!=4||hd[0]!=2||hd[1]!=2||hd[2]*256+hd[3]!=w)throw std::runtime_error("bad row");
    int i=0;
    while(i<4*w){
      int n=fgetc(f);
      const bool repeated=n>128;if(repeated)n-=128;
      if(n<=0||n>4*w-i)throw std::runtime_error("invalid RLE");
      if(repeated)memset(scan.data()+i,fgetc(f),n);
      else if(int(fread(scan.data()+i,1,n,f))!=n)throw std::runtime_error("short RLE");
      i+=n;
    }
    for(i=0;i<w;i++){
      float e=ldexpf(1.f,scan[3*w+i]-136);
      img[j*w+i]={e*scan[i],e*scan[i+w],e*scan[i+2*w]};
    }
  }
  fclose(f);
  return img;
}
byte quantize(float f){return byte(std::clamp(f*255+.5f,0.f,255.f));}
float film(float x){return std::pow(std::max(0.f,x*(2.51f*x+.03f)/(x*(2.43f*x+.59f)+.14f)),1/2.2f);}
int main(int argc,char**argv) {
  if(argc<3){puts("bake-sky input.hdr output.jpg [proof.jpg]");return 2;}
  int w=0,h=0;auto img=radiance(argv[1],w,h);
  std::vector<float> mid;
  float peak=-1; int sx=0,sy=0;
  for(int y=0;y<h/2;y++){
    for(int x=0;x<w;x++){
      auto p=img[y*w+x];float s=p.y();
      if(s>peak){peak=s;sx=x;sy=y;}
      if(y>h*.21&&y<h*.48&&(x%5==0)&&s>1e-6)mid.push_back(s);
    }
  }
  std::nth_element(mid.begin(),mid.begin()+mid.size()/2,mid.end());
  float gain=.53f/mid[mid.size()/2];
  std::vector<byte> tex(w*h/2*3);
  for(int y=0;y<h/2;y++)for(int x=0;x<w;x++){
    auto p=img[y*w+x]*gain;
    auto logencode=[](float s){return quantize(std::log2(1+s*16)/13);};
    const int i=(y*w+x)*3;
    tex[i]=logencode(p.r);tex[i+1]=logencode(p.g);tex[i+2]=logencode(p.b);
  }
  saveJPG(argv[2],tex.data(),w,h/2,96);
  printf("%s   width=%d gain=%f solar_u=%.7f elevation=%.4f peak=%.2f\n",argv[1],w,gain,(sx+.5)/w,90.-180.*(sy+.5)/h,peak*gain);
  if(argc>3) {
    const int pw=576,ph=119;
    std::vector<byte> samples(pw*ph*3);
    for(int j=0;j<ph;j++)for(int i=0;i<pw;i++){
      int x=(w+sx+(i-pw/2)*w/(pw*2))%w;
      int y=h/2-1-(ph-j-1)*w/(pw*2);
      auto p=img[y*w+x]*gain;
      samples[(j*pw+i)*3]=quantize(film(p.r));samples[(j*pw+i)*3+1]=quantize(film(p.g));samples[(j*pw+i)*3+2]=quantize(film(p.b));
    }
    saveJPG(argv[3],samples.data(),pw,ph,92);
  }
}

