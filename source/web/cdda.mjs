// Raw CD sectors contain 588 stereo samples at 44.1 kHz.
function stamp(value){
 const m=/^(\d+):(\d\d):(\d\d)$/.exec(value);
 if(!m||+m[2]>=60||+m[3]>=75)throw Error("CUE time");
 return +m[1]*4500+ +m[2]*75+ +m[3];
}
export function discLayout(groups){
 const tracks=[];
 let base=0,extra=0;
 for(const group of groups){
   const f=group.file,count=f.size/2352;
   if(!Number.isInteger(count)||count<1||group.type.toUpperCase()!=="BINARY")throw Error("CUE BINARY 2352");
   let track,previous=0;
   const first=tracks.length;
   for(const row of group.lines){
     const [kind,no,value]=row.trim().toUpperCase().split(/\s+/);
     if(kind==="TRACK"){
       if(+no!==tracks.length+1||+no>99||(+no===1?!/^MODE[12]\/2352$/.test(value):value!=="AUDIO"))throw Error("CUE track");
       track={file:f,base,count,gap:0};tracks.push(track);
     }else if(kind==="INDEX"){
       if(!track||!/^0[01]$/.test(no))throw Error("CUE index");
       const pos=stamp(value),key=no==="00"?"zero":"start";
       if(pos>=count||pos<previous||track[key]!=null||track.start!=null)throw Error("CUE index bounds");
       track[key]=previous=pos;
     }else if(kind==="PREGAP"){
       if(!track||track.start!=null)throw Error("CUE pregap");
       track.gap=stamp(no);
     }else if(kind==="POSTGAP")throw Error("CUE postgap");
   }
   if(!track)throw Error("CUE track missing");
   for(let i=first;i<tracks.length;i++){
     const t=tracks[i],next=tracks[i+1];
     t.end=next?(next.zero??next.start):count;
     if(t.start==null||t.end<=t.start||(!i&&(t.start||t.gap)))throw Error("CUE INDEX 01");
     extra+=t.gap;
     t.position=base+t.start+extra;
   }
   base+=count;
 }
 if(!tracks.length||base+extra>=450000)throw Error("CUE length");
 return {tracks,sectors:base+extra};
}
function time(n){
 const bcd=x=>Math.floor(x/10)*16+x%10;
 return [bcd(Math.floor(n/4500)),bcd(Math.floor(n/75)%60),bcd(n%75)];
}
export function writeToc(header,tracks,sectors){
 const count=tracks.length;
 header[0x811]=Math.floor(count/10)*16+count%10;
 header.set(time(sectors+1),0x81b);
 for(let i=1;i<count;i++){
   const n=i+1,p=tracks[i].position;
   header.set([1,0,Math.floor(n/10)*16+n%10,...time(p),0,...time(p+150)],0x800+30+i*10);
 }
}
function audioJob(){
 self.onmessage=async({data})=>{
   try{
     const {file,start,end}=data,n=(end-start)*2352;
     const wav=new Uint8Array(44+n),v=new DataView(wav.buffer);
     const u=(i,x)=>v.setUint32(i,x,true),h=(i,x)=>v.setUint16(i,x,true);
     u(0,0x46464952);u(4,n+36);u(8,0x45564157);u(12,0x20746d66);
     u(16,16);h(20,1);h(22,2);u(24,44100);u(28,176400);h(32,4);h(34,16);u(36,0x61746164);u(40,n);
     for(let off=0;off<n;off+=4194304){
       const pos=start*2352+off;
       const part=new Uint8Array(await file.slice(pos,Math.min(pos+4194304,end*2352)).arrayBuffer());
       if(part.length!==Math.min(n-off,4194304))throw Error("CDDA read");
       wav.set(part,44+off);
     }
     const m=await Module({print(){},printErr(){}});
     m.FS.writeFile("in.wav",wav,{canOwn:true});
     m.callMain(["-e","atrac3","-i","in.wav","-o","out.aea"]);
     const encoded=m.FS.readFile("out.aea");
     if(encoded[0]!==69||encoded[1]!==65||encoded[2]!==51)throw Error("ATRAC3 header");
     const out=encoded.slice(96);
     if(!out.length||out.length%384||Math.abs(out.length/384*1024-n/4)>3072)throw Error("ATRAC3 duration");
     self.postMessage({out},[out.buffer]);
   }catch(e){self.postMessage({error:String(e.message||e)})}
 };
}
export async function audioEncoder(signal){
 const name="vendor/atracdenc.js",embedded=globalThis.ps3Assets?.[name];
 const src=embedded?Uint8Array.from(atob(embedded),c=>c.charCodeAt(0)):await (await fetch(new URL(name,import.meta.url),{signal})).blob();
 const script=new Blob([src,"\n(",audioJob.toString(),")();"],{type:"text/javascript"});
 return async track=>{
   signal.throwIfAborted();
   if(!(track.file instanceof Blob)){
     const parts=[];
     for(let start=track.start*2352;start<track.end*2352;start+=4194304){
       signal.throwIfAborted();
       parts.push(new Blob([await track.file.slice(start,Math.min(track.end*2352,start+4194304)).arrayBuffer()]));
     }
     track={file:new Blob(parts),start:0,end:track.end-track.start};
   }
   signal.throwIfAborted();
   const url=URL.createObjectURL(script);
   let worker,abort;
   try{
     worker=new Worker(url);
     return await new Promise((resolve,reject)=>{
       abort=()=>reject(signal.reason);
       signal.addEventListener("abort",abort,{once:true});
       worker.onerror=e=>reject(Error(e.message||"ATRAC3 worker"));
       worker.onmessage=({data})=>data.out?resolve(data.out):reject(Error(data.error));
       worker.postMessage(track);
     });
   }finally{
     if(abort)signal.removeEventListener("abort",abort);
     worker?.terminate();URL.revokeObjectURL(url);
   }
 };
}
