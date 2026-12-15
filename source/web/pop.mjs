import {discLayout,writeToc,audioEncoder} from "./cdda.mjs";
import {serializeSfo} from "./retro.mjs";
import {popAssets} from "./pop-assets.mjs";
import {key,cbc,cmac,editPs2Field} from "./ps2-build.mjs";
import {buildDebugPkg} from "./build-pkg.mjs";
import {retroIcon} from "./retro-icon.mjs";
const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const str=s=>new TextEncoder().encode(s);
const bytes=n=>new Uint8Array(n);
const view=b=>new DataView(b.buffer,b.byteOffset,b.length);
const word=(b,i,n)=>view(b).setUint32(i,n,true);
const sha=async b=>new Uint8Array(await crypto.subtle.digest("SHA-1",b));
const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,"0")).join("");
const unhex=s=>Uint8Array.from(s.match(/../g),v=>parseInt(v,16));
const psx="52c0b5ca76d6134bb45fc66ca637f2c1";
export async function packEdat(data,cid){
 const count=Math.ceil(data.length/16384),start=256+count*16;
 const out=bytes(start+Math.ceil(data.length/16)*16+16),v=view(out);
 out.set(str("NPD"));v.setUint32(4,1);v.setUint32(8,3);out.set(str(cid),16);
 const name=bytes(60);name.set(str(cid));name.set(str("ISO.BIN.EDAT"),48);
 out.set(await cmac("9b515feacf75064981aa604d91a54e97",name),80);
 const omac=unhex("6ba52976efda16ef3c339fb2971e256b");
 out.set(await cmac(hex(unhex(psx).map((x,i)=>x^omac[i])),out.slice(0,96)),96);
 v.setUint32(132,16384);v.setUint32(140,data.length);
 const base=await key(unhex(psx));
 for(let i=0;i<count;i++){
   const id=bytes(16);view(id).setUint32(12,i);
   const k=await cbc(base,id),at=i*16384,n=Math.min(16384,data.length-at);
   const block=bytes(Math.ceil(n/16)*16);block.set(data.subarray(at,at+n));
   const enc=await cbc(await key(k),block);
   out.set(enc,start+at);out.set(await cmac(hex(k),enc),256+16*i);
 }
 out.set(str("EDATA packager"),out.length-16);
 out.set(await cmac(psx,out.subarray(256,start)),144);
 out.set(await cmac(psx,out.subarray(0,160)),160);
 return out;
}
// ISO.BIN.DAT curve and format from pop-fe v1.33 sign3.py
const P=1461501637330902918124456670238912170209807695871n;
const N=1461501637330902918124456319238612540852236394791n;
const G=[105945626425139563508148418928688246159615974956n,510070091837085313874263221888064838463259626207n];
const mod=(x,m=P)=>(x%m+m)%m;
function inv(x,m=P){
 let a=mod(x,m),b=m,u=1n,v=0n;
 while(a){const q=b/a;[a,b]=[b-q*a,a];[u,v]=[v-q*u,u]}
 return mod(v,m);
}
function add(a,b){
 if(!a||!b)return a||b;
 const [x,y]=a,[u,v]=b;
 if(x===u && y!==v)return null;
 const k=mod(x===u?(3n*x*x-3n)*inv(2n*y):(v-y)*inv(u-x));
 const r=mod(k*k-x-u);
 return [r,mod(k*(x-r)-y)];
}
async function sign(data){
 let t=0n;
 while(!t||t>=N)t=BigInt("0x"+hex(crypto.getRandomValues(bytes(20))));
 let a=null,b=G;
 for(let x=t;x;x>>=1n){if(x&1n)a=add(a,b);b=add(b,b)}
 const r=a[0]%N,h=BigInt("0x"+hex(await sha(data)));
 const s=mod(inv(t,N)*(h+r*0xbf21224b041f29549db25e9aade19e720a1fe0f1n),N);
 if(!r||!s)return sign(data);
 return unhex([r,s].map(n=>n.toString(16).padStart(40,"0")).join(""));
}
export function supportsPop(info){
 if(info.platform!=="PS1"||!/^([A-Z]{4})-?\d{5}$/.test(info.serial??""))return false;
 if(!info.groups)return info.stride===2352;
 try{discLayout(info.groups);return true}catch{return false}
}
export async function buildPop(chosen,title,art,crypt,output,notes,wasm){
 const {result,file,files}=chosen;
 if(!supportsPop(result))throw Error("pop-fe · raw data + CDDA");
 const id=result.serial.replace("-",""),cid="UP9000-"+id+"_00-0000000000000001";
 const disc=result.groups?.[0].file??file;
 const layout=result.groups?discLayout(result.groups):{tracks:[],sectors:disc.size/2352};
 const sectors=layout.tracks[0]?.end??disc.size/2352,B=0x9300,I=98304,total=Math.ceil(sectors/16);
 if(!Number.isInteger(sectors)||!total||total>32256)throw Error("PS1 sector size");
 const stem=file.name.replace(/\.[^.]+$/,"").toLowerCase();
 const side=ext=>files.find(f=>f.name.toLowerCase()===stem+ext);
 if(side(".sbi"))throw Error("SBI · use pop-fe for Windows");
 const custom=side(".ps3config");
 if(custom&&(custom.size<=8||custom.size>8+0x3d4))throw Error(".ps3config");
 const cfg=custom?new Uint8Array(await custom.slice(8).arrayBuffer()):decode(popAssets.db[id]||"");
 const {instance}=await WebAssembly.instantiate(wasm);
 const {memory,__heap_base,ps3_lzrc_compress}=instance.exports;
 const src=Number(__heap_base.value),dest=src+B;
 memory.grow(3);
 const mem=new Uint8Array(memory.buffer);
 const pre=decode(popAssets.pre),hdr=bytes(1048576),tail=decode(popAssets.tail);
 hdr.set(pre.subarray(I));const prefix=pre.subarray(0,I);
 const gid=str("_"+id.slice(0,4)+"_"+id.slice(4));
 const rawTitle=str(title);let limit=Math.min(127,rawTitle.length);while((rawTitle[limit]&192)===128)limit--;const label=rawTitle.subarray(0,limit);
 prefix.set(str(id),304);prefix.set(label,856);word(prefix,40+20+8*16+4,label.length+1);
 prefix.set(gid,65536+0x264);prefix.set(label,65536+0x30c);
 hdr.set(gid,0x400);hdr.set(label,0x122c);
 const audio=layout.tracks.slice(1);
 writeToc(hdr,layout.tracks.length?layout.tracks:[{}],layout.sectors);
 const work=sectors+audio.reduce((sum,t)=>sum+t.end-t.start,0);
 let length=0;
 const blocks=[];
 for(let j=0;j<total;j+=64){
   notes.signal.throwIfAborted();
   const raw=new Uint8Array(await disc.slice(j*B,Math.min(sectors*2352,(j+64)*B)).arrayBuffer());
   const group=[],hashes=[];
   for(let k=0;k<64 && j+k<total;k++){
     const part=raw.subarray(k*B,(k+1)*B);
     mem.set(part,src);
     if(part.length<B)mem.fill(0,src+part.length,dest);
     const size=ps3_lzrc_compress(dest,B*2+64,src,B);
     const data=size>0&&size<B?mem.slice(dest,dest+size):mem.slice(src,dest);
     const ix=0x4000+32*(j+k);
     word(hdr,ix,length);view(hdr).setUint16(ix+4,data.length,true);hdr[ix+6]=1;
     hashes.push(sha(data).then(d=>hdr.set(d.subarray(0,16),ix+8)));
     group.push(data);length+=data.length;
   }
   await Promise.all(hashes);
   if(notes.stage)await notes.stage.write(new Uint8Array(await new Blob(group).arrayBuffer()));
   else blocks.push(new Blob(group));
   notes.progress("identify",Math.min(sectors,(j+64)*16)/work);
 }
 if(audio.length){
   const encode=await audioEncoder(notes.signal);
   const append=async data=>{
     if(!data.length)return;
     if(notes.stage)await notes.stage.write(data);else blocks.push(new Blob([data]));
     length+=data.length;
   };
   await append(bytes((16-length%16)%16));
   let done=sectors;
   for(let i=0;i<audio.length;i++){
     const track=audio[i];
     notes.progress("audio",done/work);
     const encoded=await encode(track);
     const offset=0xc00+i*16;
     word(hdr,offset,length);word(hdr,offset+4,encoded.length);
     await append(encoded);
     done+=track.end-track.start;
     notes.progress("audio",done/work);
   }
 }
 const pad=bytes((16-length%16)%16),end=length+pad.length+hdr.length;
 word(hdr,12,end);word(hdr,0x1220,end+0x2d31);
 word(prefix,65536+16,end+32768);word(prefix,65536+0x284,end+32768+0x2d31);
 const stage=await notes.stage?.finish();
 const pbp=stage?{size:I+end+tail.length,async *chunks(){
   yield prefix;yield hdr;
   for(let i=0;i<stage.size;i+=4194304)yield new Uint8Array(await stage.slice(i,Math.min(stage.size,i+4194304)).arrayBuffer());
   if(pad.length)yield pad;yield tail;
 }}:new Blob([prefix,hdr,...blocks,pad,tail]);
 const dat=bytes(0x100400+40);
 dat.set(prefix.subarray(65536,65552));dat.set(gid,0x264);
 word(dat,0x200,1024);dat.set(hdr,1024);word(dat,1036,0);word(dat,0xffc,I+0xf0000);
 dat.fill(0,0x820,0xc00);
 if(cfg.length){dat[0x826]=32;dat.set(cfg,0x82c)}
 dat.set(await sign(dat.subarray(0,-40)),dat.length-40);
 const sfo=editPs2Field(editPs2Field(decode(popAssets.sfo),"TITLE",title),"TITLE_ID",id);
 const mc=new Blob([decode(popAssets.mc)]);
 const entries={"PARAM.SFO":new Blob([sfo]),"PS3LOGO.DAT":new Blob([decode(popAssets.logo)]),"USRDIR":null,
 "USRDIR/CONFIG":new Blob([decode(popAssets.cfg)]),"USRDIR/CONTENT":null,"USRDIR/CONTENT/EBOOT.PBP":pbp,
 "USRDIR/ISO.BIN.DAT":new Blob([dat]),"USRDIR/ISO.BIN.EDAT":new Blob([await packEdat(dat,cid)]),
 "USRDIR/SAVEDATA":null,"USRDIR/SAVEDATA/SCEVMC0.VMP":mc,"USRDIR/SAVEDATA/SCEVMC1.VMP":mc,
 "USRDIR/PS3DISC.JSON":new Blob([JSON.stringify({serial:result.serial,version:result.version})])};
 const save=serializeSfo({CATEGORY:"MS",PARENTAL_LEVEL:1,SAVEDATA_DETAIL:"",SAVEDATA_DIRECTORY:id,SAVEDATA_FILE_LIST:bytes(3168),SAVEDATA_PARAMS:bytes(128),SAVEDATA_TITLE:"",TITLE:title});
 entries["USRDIR/SAVEDATA/PARAM.SFO"]=new Blob([save]);
 if(art.saveIcon&&!art.removeIcon)entries["USRDIR/SAVEDATA/ICON0.PNG"]=art.saveIcon;
 if(!art.removeIcon)entries["ICON0.PNG"]=art.icon??new Blob([decode(retroIcon)]);
 if(art.background)entries["PIC1.PNG"]=art.background;
 await buildDebugPkg(Object.keys(entries).sort().map(name=>({name,file:entries[name]})),cid,6,crypt,p=>output.write(p),notes);
 return {id,pkg:await output.finish()};
}
