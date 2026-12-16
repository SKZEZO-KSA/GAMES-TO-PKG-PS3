import {buildDebugPkg} from "./build-pkg.mjs";
import {prepareRetroSelf} from "./retro-self.mjs";
import {retroIcon} from "./retro-icon.mjs";

async function bundledFile(asset,notifications){
  let bytes;
  if(globalThis.ps3Assets?.[asset]){
    const raw=atob(globalThis.ps3Assets[asset]);
    bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  }else if(import.meta.url.startsWith("file:") && typeof process!=="undefined" && process.versions?.node){
    bytes=new Uint8Array(await (await import("node:fs/promises")).readFile(new URL(asset,import.meta.url)));
  }else{
    const response=await fetch(new URL(asset,import.meta.url),{signal:notifications.signal});
    if(!response.ok)throw Error(asset);
    bytes=new Uint8Array(await response.arrayBuffer());
  }
  return bytes;
}
const otherCores={
 fceumm:["nestopia","quicknes","fceumm_classic"],gambatte:["gambatte_classic"],
 genesis_plus_gx:["genesis_plus_gx_classic"],vba_next:["mednafen_gba","vba_next_classic"],
 snes9x2010:["snes9x_next"],stella2014:["stella"],fb_alpha:["mame78"]
};
export function compatibleCores(info){

  if(!info.core)return [];
  const extras=info.ext==="fds"?["nestopia","fceumm_classic"]:otherCores[info.core]||[];
  return [info.core,...extras];
}
const types={
  zip:["Arcade","fb_alpha"],wad:["Doom","prboom"],pak:["Quake","tyrquake"],
  nes:["NES","fceumm"],fds:["Famicom Disk System","fceumm"],
  sfc:["SNES","snes9x2010"],smc:["SNES","snes9x2010"],
  gb:["Game Boy","gambatte"],gbc:["GBC","gambatte"],gba:["GBA","vba_next"],
  md:["Mega Drive","genesis_plus_gx"],gen:["Genesis","genesis_plus_gx"],
  sms:["Master System","genesis_plus_gx"],gg:["Game Gear","genesis_plus_gx"],
  pce:["PC Engine","mednafen_pce_fast"],ngp:["Neo Geo Pocket","mednafen_ngp"],
  ngc:["Neo Geo Pocket Color","mednafen_ngp"],vb:["Virtual Boy","mednafen_vb"],
  ws:["WonderSwan","mednafen_wswan"],wsc:["WonderSwan Color","mednafen_wswan"],
  a26:["Atari 2600","stella2014"],nds:["Nintendo DS","salsads"]
};
const enc=new TextEncoder(), dec=new TextDecoder("windows-1252");
const view=b=>new DataView(b.buffer,b.byteOffset,b.byteLength);
const filename=file=>file.name.replace(/\.[^.]+$/,"");
const tidy=b=>dec.decode(b).replace(/\0.*$/s,"").replace(/[\x00-\x1f\x7f-\x9f]/g,"").trim();
const u32=n=>{const b=new Uint8Array(4);view(b).setUint32(0,n,true);return b;};

async function cartridgeType(file){
  if(file.size>64*1024**2 || file.size<16)return;
  const data=new Uint8Array(await file.slice(0,0x10200).arrayBuffer());
  const marker=(at,value)=>value.split("").every((c,i)=>data[at+i]===c.charCodeAt(0));
  if(marker(0,"NES\x1a"))return "nes";
  if(marker(256,"SEGA GENESIS") || marker(256,"SEGA MEGA DRIVE"))return "md";
  if(marker(4,"\x24\xff\xae\x51") && data[178]===150)return "gba";
  if(marker(260,"\xce\xed\x66\x66"))return data[323]&128?"gbc":"gb";
  const skip=file.size%1024===512?512:0;
  for(const pos of [0x7fc0+skip,0xffc0+skip]){
    if(data.length<pos+32)continue;
    const header=view(data);
    if((data[pos+21]&0xe0)===32 && (header.getUint16(pos+28,true)^header.getUint16(pos+30,true))===65535)return skip?"smc":"sfc";
  }
}
export async function retroInfo(file){
  let ext=file.name.split(".").at(-1).toLowerCase();
  if(ext==="bin")ext=await cartridgeType(file);
  const type=types[ext];
  if(!Object.hasOwn(types,ext))return;
  const [platform,core]=type;
  const data=new Uint8Array(await file.slice(0,0x410200).arrayBuffer());
  const magic=dec.decode(data.subarray(0,4));
  if((ext==="zip" && (magic!=="PK\x03\x04" || !/^[a-z0-9_-]+\.zip$/i.test(file.name))) ||
     (ext==="wad" && magic!=="IWAD") || (ext==="pak" && magic!=="PACK"))
    throw Object.assign(Error("Unsupported"),{code:"UNSUPPORTED_FORMAT"});
  const print=(from,count)=>tidy(data.subarray(from,from+count));
  const fallback=filename(file).replace(/^\d{4}\s*-\s*/,"").replace(/\s+(?:\([^)]*\)|\[[^\]]*\])(?:\s+(?:\([^)]*\)|\[[^\]]*\]))*$/,"");
  let serial,internal,version;
  if(ext==="gba" && data.length>=0xbd){ internal=print(0xa0,12);serial=print(0xac,4);version=data[0xbc]; }
  if(["gb","gbc"].includes(ext) && data.length>=0x150){internal=print(0x134,data[0x143]&0x80?15:16);version=data[0x14c];}
  if(ext==="nds" && data.length>=0x20){internal=print(0,12);serial=print(12,4);version=data[0x1e];}
  if(["md","gen"].includes(ext) && data.length>=0x190 && print(0x100,4)==="SEGA"){
    internal=print(0x150,48);serial=print(0x180,14);version=serial.match(/-(\d{2})$/)?.[1];
  }
  if(["sfc","smc"].includes(ext)){
    const skip=file.size%1024===512?512:0;
    for(const header of [0x7fc0,0xffc0,0x40ffc0].map(n=>n+skip)){
      if(header+32>data.length)continue;
      const sum=view(data).getUint16(header+28,true)^view(data).getUint16(header+30,true);
      if(sum!==0xffff || (data[header+21]&0xe0)!==0x20)continue;
      internal=print(header,21);version=data[header+27];break;
    }
  }
  return {platform,core,ext,title:fallback||filename(file),serial,version:version??file.name.match(/\(Rev\s+([^)]+)\)/i)?.[1],
    internalTitle:internal||undefined};
}

export function writeSfo(title,id,dataOnly=false){
  return serializeSfo({
    APP_VER:"01.00",ATTRIBUTE:dataOnly?0:0x400095,BOOTABLE:dataOnly?0:1,CATEGORY:dataOnly?"GD":"HG",
    PS3_SYSTEM_VER:"01.8000",RESOLUTION:63,SOUND_FORMAT:21,TITLE:title,TITLE_ID:id,VERSION:"01.00"
  });
}
export function serializeSfo(fields){
  const align=n=>Math.ceil(n/4)*4;
  const keys=Object.keys(fields);
  const items=keys.map(name=>{
    const value=fields[name], key=enc.encode(name+"\0");
    if(typeof value==="number")return {key,format:0x404,data:u32(value),capacity:4};
    if(value instanceof Uint8Array)return {key,format:4,data:value,capacity:value.length};
    let b=enc.encode(value);
    if(name==="TITLE"&&b.length>127){
      let n=127;while((b[n]&0xc0)===0x80)n--;b=b.subarray(0,n);
    }
    const data=new Uint8Array(b.length+1);data.set(b);
    const capacity=name==="TITLE"?128:name==="TITLE_ID"?16:align(data.length);
    return {key,format:0x204,data,capacity};
  });
  const keyStart=20+items.length*16;
  const dataStart=align(keyStart+items.reduce((n,e)=>n+e.key.length,0));
  const a=new Uint8Array(dataStart+items.reduce((n,e)=>n+e.capacity,0));
  const v=view(a);v.setUint32(0,0x00505346);v.setUint32(4,0x101,true);
  v.setUint32(8,keyStart,true);v.setUint32(12,dataStart,true);v.setUint32(16,items.length,true);
  let k=0,d=0;
  items.forEach((item,i)=>{
    const p=20+16*i;
    v.setUint16(p,k,true);v.setUint16(p+2,item.format,true);v.setUint32(p+4,item.data.length,true);
    v.setUint32(p+8,item.capacity,true);v.setUint32(p+12,d,true);
    a.set(item.key,keyStart+k);a.set(item.data,dataStart+d);k+=item.key.length;d+=item.capacity;
  });
  return a;
}

export async function buildRetroPkg({rom,launcher,title,icon,background,removeIcon=false,selectedCore,companions=[]},crypt,notifications={}){
  const info=await retroInfo(rom);
  if(!info?.core)throw Error("No PS3 RetroArch profile for this ROM format");
  if(rom.size<16 || rom.size>64*1024**2)throw Error("Invalid or oversized ROM");
  const selected=selectedCore||info.core;
  if(!compatibleCores(info).includes(selected))throw Error("Incompatible core");
  const source=selected===info.core?rom:new Blob([selected,"\0",rom]);
  const hash=view(new Uint8Array(await crypto.subtle.digest("SHA-256",await source.arrayBuffer())));
  const prefix={nes:"YN",fds:"YF",sfc:"YS",smc:"YS",gb:"YB",gbc:"YC",gba:"YA",md:"YM",gen:"YM",sms:"YT",gg:"YG",a26:"YV",pce:"YP",ngp:"YK",ngc:"YL",vb:"YU",ws:"YW",wsc:"YX",zip:"YE",wad:"YD",pak:"YQ"}[info.ext];
  if(!prefix)throw Error("Missing platform ID");
  const id=prefix+String.fromCharCode(65+hash.getUint8(4)%26,65+hash.getUint8(5)%26)+String(hash.getUint32(0)%100000).padStart(5,"0");
  const cid="UP0001-"+id+"_00-RETROXMB00000001";
  title=title?.trim() || info.title;
  const base="/dev_hdd0/game/"+id+"/USRDIR";
  const filename=selected+"_libretro_ps3.SELF";
  const core=base+"/cores/"+filename;
  const asset="vendor/cores/"+filename;
  const bytes=await bundledFile(asset,notifications);
  if(bytes.length<1024 || view(bytes).getUint32(0)!==0x53434500)throw Error(filename);
  const imageName=info.ext==="zip"?rom.name:info.ext==="pak"?"pak0.pak":"game."+info.ext;
  const config=["libretro_path = \""+core+"\"",
    "libretro_rom_path = \""+base+"/roms/"+imageName+"\"",
    "savefile_directory = \""+base+"/savefiles\"","savestate_directory = \""+base+"/savestates\"",
    "video_vsync = \"true\"","audio_sync = \"true\"","rewind_enable = \"false\""].join("\n")+"\n";
  const values={
    "ICON0.PNG":new Blob([Uint8Array.from(atob(retroIcon),c=>c.charCodeAt(0))]),
    "PARAM.SFO":new Blob([writeSfo(title,id)]),
    "USRDIR":null,"USRDIR/EBOOT.BIN":await prepareRetroSelf(launcher),"USRDIR/retroarch.cfg":new Blob([config]),
    "USRDIR/cores":null,["USRDIR/cores/"+filename]:new Blob([bytes]),
    "USRDIR/roms":null,["USRDIR/roms/"+imageName]:rom,
    "USRDIR/savefiles":null,"USRDIR/savestates":null,
    "USRDIR/PS3DISC.JSON":new Blob([JSON.stringify({serial:info.serial,version:info.version===undefined?undefined:String(info.version)})])
  };
  if(selected==="prboom"){
    values["USRDIR/system"]=null;
    values["USRDIR/system/prboom.wad"]=new Blob([await bundledFile("vendor/prboom.wad",notifications)]);
    values["USRDIR/retroarch.cfg"]=new Blob([config,'system_directory = "'+base+'/system"\n']);
  }
  if(selected==="tyrquake"){
    if(!/^pak0\.pak$/i.test(rom.name))throw Error("Select pak0.pak");
    for(const extra of companions.filter(f=>/^pak[1-9]\.pak$/i.test(f.name))){
      if(dec.decode(await extra.slice(0,4).arrayBuffer())!=="PACK")throw Error(extra.name);
      values["USRDIR/roms/"+extra.name.toLowerCase()]=extra;
    }
  }
  if(removeIcon)delete values["ICON0.PNG"];
  for(const [name,art,w,h] of [["ICON0.PNG",icon,320,176],["PIC1.PNG",background,1920,1080]]){
    if(!art)continue;
    const p=view(new Uint8Array(await art.slice(0,24).arrayBuffer()));
    if(art.size>8*1024**2 || p.byteLength!==24 || p.getUint32(0)!==0x89504e47 || p.getUint32(4)!==0x0d0a1a0a ||
      p.getUint32(12)!==0x49484452 || !p.getUint32(16) || !p.getUint32(20) || p.getUint32(16)>w || p.getUint32(20)>h)
      throw Error(name+" requires PNG up to "+w+" × "+h);
    values[name]=art;
  }
  const chunks=[];
  await buildDebugPkg(Object.keys(values).sort().map(name=>({name,file:values[name]})),cid,5,crypt,b=>chunks.push(b),notifications);
  return {id,title,core,pkg:new Blob(chunks)};
}

