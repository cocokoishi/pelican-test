// Directional gravity spectrum, periodic 32 m tile. The two slopes occupy
// red and green, and the normalised surface elevation is stored in blue.
// g++ -O3 -std=c++17 swell.cpp -lwebp -o swell
#include <webp/encode.h>
#include <algorithm>
#include <cmath>
#include <complex>
#include <cstdint>
#include <cstdio>
#include <random>
#include <vector>
using namespace std;
using Wave=complex<float>;
const int N=1024;
const float tau=6.28318530718f;
void inverse(Wave* base,int stride){
 for(int i=1,j=0;i<N;++i){
   int bit=N>>1;
   for(;j&bit;bit>>=1)j^=bit;
   j^=bit;
   if(i<j)swap(base[i*stride],base[j*stride]);
 }
 for(int d=1;d<N;d*=2){
   Wave step=polar(1.f,tau/(2*d));
   for(int head=0;head<N;head+=2*d){
     Wave w=1;
     for(int j=0;j<d;j++){
       Wave a=base[(head+j)*stride],b=base[(head+j+d)*stride]*w;
       base[(head+j)*stride]=a+b;
       base[(head+j+d)*stride]=a-b;
       w*=step;
     }
   }
 }
}
void plane(vector<Wave>& field){
 for(int j=0;j<N;j++)inverse(field.data()+j*N,1);
 for(int j=0;j<N;j++)inverse(field.data()+j,N);
}
uint8_t byte1(float n){return uint8_t(min(255.f,max(0.f,127.99f+n*47.74f)));}
int main(){
 vector<Wave> x(N*N),z(N*N),surface(N*N);
 mt19937 gen(367231);
 normal_distribution<float> g(0,1);
 // Longer waves are evaluated in the vertex shader so their phases can
 // travel separately. Store the shorter, directional waves in this tile.
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){
   float kx=tau/32.f*(i<N/2?i:i-N);
   float kz=tau/32.f*(j<N/2?j:j-N);
   float k2=kx*kx+kz*kz;
   if(k2==0)continue;
   float wind=(kx*.531f+kz*.847f)/sqrtf(k2);
   float energy=expf(-2.48f*2.48f/k2-.000694f*k2)*(.126f+.874f*powf(wind,4.f))/(k2*k2);
   int p=j*N+i;
   Wave wave=Wave(g(gen),g(gen))*sqrtf(energy);
   surface[p]=wave;
   x[p]=wave*Wave(0,kx); z[p]=wave*Wave(0,kz);
 }
 plane(x);plane(z);plane(surface);
 double slope=0,h=0;
 for(int i=0;i<N*N;i++){
  slope+=x[i].real()*x[i].real()+z[i].real()*z[i].real();
  h+=surface[i].real()*surface[i].real();
 }
 slope=sqrt(slope/(2*N*N));
 h=sqrt(h/(N*N));
 vector<uint8_t> data(3*N*N);
 for(int i=0;i<N*N;i++){
   data[3*i]=byte1(x[i].real()/slope);
   data[3*i+1]=byte1(z[i].real()/slope);
   data[3*i+2]=byte1(surface[i].real()/h);
 }
 uint8_t* encoded=nullptr;
 size_t size=WebPEncodeRGB(data.data(),N,N,N*3,97,&encoded);
 if(!size)return 1;
 FILE* out=fopen("swell.webp","wb");
 if(!out)return 2;
 fwrite(encoded,1,size,out);fclose(out);
 printf("%d KiB\n",int(size/1024));
 WebPFree(encoded);
}

