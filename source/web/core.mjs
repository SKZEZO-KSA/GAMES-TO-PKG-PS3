import {retroInfo} from "./retro.mjs";
const text = bytes => new TextDecoder().decode(bytes);
const clean = bytes => text(bytes).replace(/\0.*$/s, "");
const view = bytes => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
const u64 = (v,p) => {
  const n = Number(v.getBigUint64(p));
  if (!Number.isSafeInteger(n)) throw Error("Invalid 64-bit offset");
  return n;
};
async function read(file, offset, size) {
  if (!Number.isSafeInteger(offset) || offset < 0 || size < 0 || offset + size > file.size)
    throw Error("Invalid file range");
  return new Uint8Array(await file.slice(offset, offset + size).arrayBuffer());
}
export function sfo(bytes) {
  const v = view(bytes);
  if (v.getUint32(0) !== 0x00505346) throw Error("Invalid PARAM.SFO");
  const keys = v.getUint32(8,true), data = v.getUint32(12,true), count = v.getUint32(16,true);
  if (20 + count*16 > keys || keys > data || data > bytes.length) throw Error("Invalid SFO table");
  const out = Object.create(null);
  for (let p=20; p<20+count*16; p+=16) {
    const k=keys+v.getUint16(p,true), f=v.getUint16(p+2,true);
    const n=v.getUint32(p+4,true), d=data+v.getUint32(p+12,true);
    if (k>=data || d+n>bytes.length) throw Error("Invalid SFO entry");
    out[clean(bytes.subarray(k,data))]=f===0x404 && n===4 ? v.getUint32(d,true) : clean(bytes.subarray(d,d+n));
  }
  return out;
}
export async function pkg(file, crypto = globalThis.crypto, engine) {
  const header=await read(file,0,128), h=view(header), kind=h.getUint32(4);
  if (h.getUint32(0)!==0x7f504b47 || ![1,0x80000001].includes(kind)) throw Error("Expected PS3 PKG");
  const offset=u64(h,32), size=u64(h,40), count=h.getUint32(20), retail=kind===0x80000001;
  if (offset<192 || offset+size>file.size || u64(h,24)!==file.size || count>100000) throw Error("Invalid PKG header");
  if (!crypto?.subtle) throw Error("Web Crypto requires HTTPS or localhost");
  const key=retail && await crypto.subtle.importKey("raw",Uint8Array.from([0x2e,0x7b,0x71,0xd7,0xc9,0xc9,0xa1,0x4e,0xa3,0x22,0x1f,0x18,0x88,0x28,0xb8,0xf8]),"AES-CTR",false,["decrypt"]);
  async function decrypt(pos,len) {
    if (pos<0 || pos+len>size || len>16*1024*1024) throw Error("Invalid PKG data range");
    const skip=pos%16, block=BigInt(Math.floor(pos/16)), cipher=await read(file,offset+pos-skip,len+skip);
    if (!cipher.length) return cipher;
    if (retail) {
      const iv=header.slice(112,128), v=view(iv), sum=v.getBigUint64(8)+block;
      v.setBigUint64(8,sum); v.setBigUint64(0,v.getBigUint64(0)+(sum>>64n));
      return new Uint8Array(await crypto.subtle.decrypt({name:"AES-CTR",counter:iv,length:128},key,cipher)).subarray(skip);
    }
    if(engine)return engine.xor(cipher,header.subarray(96,112),BigInt(pos-skip)).subarray(skip);
    const seed=new Uint8Array(64), counter=view(seed);
    seed.set(header.subarray(96,104)); seed.set(seed.subarray(0,8),8);
    seed.set(header.subarray(104,112),16); seed.set(seed.subarray(16,24),24);
    for (let p=0; p<cipher.length; p+=16) {
      counter.setBigUint64(56,block+BigInt(p/16));
      const pad=new Uint8Array(await crypto.subtle.digest("SHA-1",seed));
      for(let i=0;i<16 && p+i<cipher.length;i++) cipher[p+i]^=pad[i];
    }
    return cipher.subarray(skip);
  }
  const table=view(await decrypt(0,count*32)), entries=[];
  let namesEnd=count*32;
  for(let p=0;p<table.byteLength;p+=32) {
    const start=table.getUint32(p), length=table.getUint32(p+4);
    const position=u64(table,p+8), lengthBytes=u64(table,p+16);
    if(start<count*32 || length<1 || length>32768 || start+length>size || position+lengthBytes>size) throw Error("Invalid entry");
    namesEnd=Math.max(namesEnd,start+length);
    entries.push({start,length,position,size:lengthBytes,flags:table.getUint32(p+24)});
  }
  const names=await decrypt(count*32,namesEnd-count*32);
  for(const entry of entries) entry.name=clean(names.subarray(entry.start-count*32,entry.start-count*32+entry.length));
  const find=name=>entries.find(e=>e.name.split("/").at(-1).toUpperCase()===name);
  const metadata=find("PARAM.SFO"), image=find("ICON0.PNG"), background=find("PIC1.PNG");
  const embedded=entries.find(e=>e.name.replace(/^\//,"").toUpperCase()==="USRDIR/PS3DISC.JSON" && e.size<=4096);
  let discFields={};
  if(embedded) {
    try {
      const data=JSON.parse(text(await decrypt(embedded.position,embedded.size)));
      for(const key of ["serial","version"]) if(typeof data?.[key]==="string") discFields[key]=data[key];
    } catch {}
  }
  return {contentId:clean(header.subarray(48,96)), kind:retail?"Retail":"Debug", entries,
    ...discFields, hasDiscMetadata:Boolean(embedded), readEntry:entry=>decrypt(entry.position,entry.size),
    readPart:(entry,start,length)=>{
      if(!entries.includes(entry)||start<0||length<0||start+length>entry.size)throw Error("Invalid entry range");
      return decrypt(entry.position+start,length);
    },
    fields:metadata ? sfo(await decrypt(metadata.position,metadata.size)) : {},
    image:image ? await decrypt(image.position,image.size) : undefined,
    background:background ? await decrypt(background.position,background.size) : undefined};
}

export async function cueTracks(file){
  if(file.size>1024*1024)throw Error("CUE too large");
  const groups=[];
  for(const line of (await file.text()).split(/\r\n?|\n/)){
    const match=line.match(/^\s*FILE\s+(?:"([^"]+)"|(.+?))\s+(\S+)\s*$/i);
    if(match){
      const name=(match[1]||match[2]).split(/[\\/]/).at(-1);
      if(!name || name==="." || name==="..")throw Error("Invalid CUE filename");
      groups.push({name,type:match[3],lines:[]});
    }else if(groups.length)groups.at(-1).lines.push(line);
  }
  if(!groups.length)throw Error("No FILE entries in CUE");
  return groups;
}
export function matchTrack(name,files){
  const key=name.normalize("NFC").toLowerCase();
  const matches=target=>files.filter(f=>f.name.normalize("NFC").toLowerCase()===target);
  let found=matches(key);
  if(!found.length && !name.includes("."))found=matches(key+".bin");
  if(found.length>1)throw Error("Ambiguous CUE file: "+name);
  return found[0];
}
export async function cue(file,files){
  const groups=await cueTracks(file);
  const missing=[];
  for(const group of groups){
    group.file=matchTrack(group.name,files);
    if(!group.file)missing.push(group.name);
  }
  if(missing.length)throw Object.assign(Error("Missing CUE files: "+missing.join(", ")),{code:"CUE_TRACKS",missing});
  return groups;
}

const msf = (m,s,f) => {
  if(+s>=60 || +f>=75) throw Error("Invalid CUE timestamp");
  return (+m*60 + +s)*75 + +f;
};
export function mergeCue(groups, name) {
  let offset=0;
  const lines=['FILE "'+name.replace(/["\r\n]/g,"_")+'" BINARY'];
  for(const group of groups) {
    const modes=[...group.lines.join("\n").matchAll(/^\s*TRACK\s+\d+\s+(\S+)/gim)];
    if(group.type.toUpperCase()!=="BINARY" || group.file.size%2352 || !modes.length ||
       modes.some(m=>!/^(AUDIO|MODE[12]\/2352)$/i.test(m[1])))
      throw Error("Merge supports raw BINARY 2352 only");
    let index=false;
    for(const line of group.lines) {
      if(/^\s*INDEX\b/i.test(line)) {
        const m=line.match(/^(\s*INDEX\s+\d+\s+)(\d+):(\d+):(\d+)\s*$/i);
        if(!m) throw Error("Invalid CUE index");
        const local=msf(...m.slice(2));
        if(local*2352>=group.file.size) throw Error("CUE index beyond track file");
        const t=offset+local;
        const stamp=[Math.floor(t/4500),Math.floor(t/75)%60,t%75].map(x=>String(x).padStart(2,"0")).join(":");
        lines.push(m[1]+stamp); index=true;
      } else if(!/^\s*$/.test(line)) lines.push(line);
    }
    if(!index) throw Error("CUE track file has no INDEX");
    offset+=group.file.size/2352;
  }
  return {bin:new Blob(groups.map(x=>x.file)),cue:new Blob([lines.join("\r\n")+"\r\n"],{type:"text/plain"})};
}

export async function disc(file, start=0, forced, rawOffset, probe=true) {
  for(const [stride, base] of forced ? [[forced,rawOffset]] : [[2048,0],[2352,16],[2352,24],[2336,8]]) {
    if ((start+16)*stride+base+2048>file.size) continue;
    const sector=lba=>read(file,(start+lba)*stride+base,2048);
    async function extent(lba,size) {
      if(size>4*1024*1024) throw Error("ISO directory or metadata exceeds limit");
      const out=new Uint8Array(size);
      for(let p=0;p<size;p+=2048) out.set((await sector(lba+p/2048)).subarray(0,Math.min(2048,size-p)),p);
      return out;
    }
    async function list(lba,size) {
      const a=await extent(lba,size), v=view(a), files=[];
      for(let p=0;p<a.length;) {
        const len=a[p];
        if(!len) {p=(Math.floor(p/2048)+1)*2048;continue;}
        if(len<34 || p+len>a.length || 33+a[p+32]>len) throw Error("Invalid ISO directory record");
        files.push({name:clean(a.subarray(p+33,p+33+a[p+32])).split(";")[0].toUpperCase(),
          lba:v.getUint32(p+2,true),size:v.getUint32(p+10,true)});
        p+=len;
      }
      return files;
    }
    let pv=await sector(16);
    if(text(pv.subarray(1,6))!=="CD001") continue;
    for(let i=17;pv[0]!==1 && pv[0]!==255 && i<48;i++) pv=await sector(i);
    if(pv[0]!==1) continue;
    const v=view(pv), root=await list(v.getUint32(158,true),v.getUint32(166,true));
    const system=root.find(x=>x.name==="SYSTEM.CNF"), psp=root.find(x=>x.name==="PSP_GAME");
    if(psp) {
      const path=await list(psp.lba,psp.size);
      const param=path.find(x=>x.name==="PARAM.SFO"), icon=path.find(x=>x.name==="ICON0.PNG");
      return {platform:"PSP",fields:param?sfo(await extent(param.lba,param.size)):{},image:icon?await extent(icon.lba,icon.size):undefined};
    }
    if(!system) {
      const fallback=root.find(x=>/^[A-Z]{4}_\d{3}\.\d{2}$/.test(x.name));
      return {platform:root.some(x=>x.name==="PSX.EXE")?"PS1":"ISO9660", serial:fallback?.name.replace("_","-").replace(".",""), volume:clean(pv.subarray(40,72)).trim(),stride};
    }
    const cnf=text(await extent(system.lba,system.size)), boot=cnf.match(/^\s*(BOOT2?)\s*=\s*(.+)$/im);
    const id=boot?.[2].match(/([A-Z]{4})[_-](\d{3})[.](\d{2})/i);
    return {platform:boot?.[1].toUpperCase()==="BOOT2"?"PS2":"PS1",
      serial:id ? (id[1]+"-"+id[2]+id[3]).toUpperCase() : undefined,
      version:cnf.match(/^\s*VER\s*=\s*(\S+)/im)?.[1],volume:clean(pv.subarray(40,72)).trim(),stride,rawOffset:base};
  }
  if(probe) throw Error("No supported ISO9660 volume found");
}
export async function inspect(file, all=[file]) {
  const ext=file.name.split(".").at(-1).toLowerCase();
  const retro=await retroInfo(file);
  if(retro)return retro;
  if(ext==="pkg") return {platform:"PS3 PKG",...await pkg(file)};
  if(ext==="cue") {
    const groups=await cue(file,all);
    for(const group of groups) {
      if(group.type.toUpperCase()!=="BINARY") continue;
      const mode=group.lines.join("\n").match(/^\s*TRACK\s+\d+\s+MODE([12])\/(2048|2336|2352)\s*(?:(?!\s*TRACK).*\r?\n)*?\s*INDEX\s+01\s+(\d+):(\d+):(\d+)/im);
      if(!mode) continue;
      const stride=+mode[2], base=stride===2048?0:stride===2336?8:mode[1]==="2"?24:16;
      const info=await disc(group.file,msf(...mode.slice(3)),stride,base,false);
      if(info) return {...info,groups};
    }
    return {platform:"CUE",groups};
  }
  if(ext==="pbp") {
    const h=view(await read(file,0,40));
    if(h.getUint32(0)!==0x00504250) throw Error("Invalid PBP");
    const a=h.getUint32(8,true), b=h.getUint32(12,true), c=h.getUint32(16,true), bg=h.getUint32(28,true), end=h.getUint32(32,true);
    if(!(40<=a && a<=b && b<=c && c<=bg && bg<=end && end<=file.size) || Math.max(b-a,c-b,end-bg)>16*1024*1024) throw Error("Invalid PBP section");
    return {platform:"PBP",fields:sfo(await read(file,a,b-a)),image:c>b?await read(file,b,c-b):undefined,background:end>bg?await read(file,bg,end-bg):undefined};
  }
  const systems={gba:"GBA",gb:"Game Boy",gbc:"GBC",nes:"NES",fds:"Famicom Disk System",sfc:"SNES",smc:"SNES",a26:"Atari 2600",a78:"Atari 7800",lnx:"Atari Lynx",md:"Mega Drive",gen:"Genesis",sms:"Master System",gg:"Game Gear",pce:"PC Engine",ws:"WonderSwan",wsc:"WonderSwan Color",cso:"CSO",chd:"CHD",ppf:"PPF",ips:"IPS",sbi:"SBI",bps:"BPS",xdelta:"xdelta"};
  if(Object.hasOwn(systems,ext)) {
    const out={platform:systems[ext]};
    if(ext==="gba" && file.size>=0xbd) {
      const h=await read(file,0xa0,29);
      out.volume=clean(h.subarray(0,12)).trim();out.serial=clean(h.subarray(12,16));out.version=h[28];
    }
    return out;
  }
  if(!["iso","bin","img"].includes(ext))throw Object.assign(Error("Unsupported"),{code:"UNSUPPORTED_FORMAT"});
  return disc(file);
}


