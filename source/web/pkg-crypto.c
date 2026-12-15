#include <stdint.h>

#define BUFFER_SIZE (1024 * 1024)
static uint8_t input[BUFFER_SIZE], digest[20], pending[64];
static uint32_t state[5];
static uint64_t length;
static unsigned used;

static uint32_t rotate(uint32_t value, unsigned count) {
    return (value << count) | (value >> (32 - count));
}
static uint32_t read_word(const uint8_t *p) {
    return ((uint32_t)p[0]<<24) | ((uint32_t)p[1]<<16) | ((uint32_t)p[2]<<8) | p[3];
}
static void write_word(uint8_t *p, uint32_t value) {
    p[0]=value>>24; p[1]=value>>16; p[2]=value>>8; p[3]=value;
}
static void reset(uint32_t *h) {
    h[0]=0x67452301; h[1]=0xefcdab89; h[2]=0x98badcfe; h[3]=0x10325476; h[4]=0xc3d2e1f0;
}
static void compress(uint32_t *h, const uint32_t *words) {
    uint32_t w[80];
    for(unsigned i=0;i<16;i++) w[i]=words[i];
    for(unsigned i=16;i<80;i++) w[i]=rotate(w[i-3]^w[i-8]^w[i-14]^w[i-16],1);
    uint32_t a=h[0], b=h[1], c=h[2], d=h[3], e=h[4];
    for(unsigned i=0;i<80;i++) {
        uint32_t f,k,t;
        if(i<20){ f=(b&c)|(~b&d); k=0x5a827999; }
        else if(i<40){ f=b^c^d; k=0x6ed9eba1; }
        else if(i<60){ f=(b&c)|(b&d)|(c&d); k=0x8f1bbcdc; }
        else { f=b^c^d; k=0xca62c1d6; }
        t=rotate(a,5)+f+e+k+w[i];
        e=d; d=c; c=rotate(b,30); b=a; a=t;
    }
    h[0]+=a; h[1]+=b; h[2]+=c; h[3]+=d; h[4]+=e;
}
static void consume(const uint8_t *p) {
    uint32_t words[16];
    for(unsigned i=0;i<16;i++) words[i]=read_word(p+4*i);
    compress(state,words);
}

uint8_t *buffer(void){ return input; }
void hash_start(void){ reset(state); used=0; length=0; }
void hash_update(unsigned count) {
    length+=count;
    unsigned offset=0;
    if(used){
        while(used<64 && offset<count) pending[used++]=input[offset++];
        if(used==64){consume(pending);used=0;}
    }
    while(count-offset>=64){consume(input+offset);offset+=64;}
    while(offset<count)pending[used++]=input[offset++];
}
uint8_t *hash_final(void) {
    pending[used++]=0x80;
    if(used>56){
        while(used<64)pending[used++]=0;
        consume(pending);used=0;
    }
    while(used<56)pending[used++]=0;
    write_word(pending+56,(uint32_t)(length>>29));
    write_word(pending+60,(uint32_t)(length<<3));
    consume(pending);
    for(unsigned i=0;i<5;i++)write_word(digest+4*i,state[i]);
    return digest;
}

void pkg_xor(unsigned size, unsigned skip, uint32_t high, uint32_t low,
             uint32_t k0, uint32_t k1, uint32_t k2, uint32_t k3) {
    uint32_t seed[16]={k0,k1,k0,k1,k2,k3,k2,k3,0,0,0,0,0,0,0,0};
    const uint32_t padding[16]={0x80000000,0,0,0,0,0,0,0,0,0,0,0,0,0,0,512};
    unsigned pos=0;
    while(pos<size){
        uint32_t h[5];
        seed[14]=high;
        seed[15]=low;
        if(++low==0)++high;
        reset(h);
        compress(h,seed);
        compress(h,padding);
        while(skip<16 && pos<size){
            input[pos++]^=(uint8_t)(h[skip/4]>>(24-(skip%4)*8));
            ++skip;
        }
        skip=0;
    }
}
