import {blankVmc} from "./blank-vmc.mjs";
import {disc,pkg} from "./core.mjs";
import {buildDebugPkg} from "./build-pkg.mjs";
import {ps2Defaults} from "./ps2-defaults.mjs";

export const placeholderId=ps2Defaults.contentId;
const segment=16384, encoding=new TextEncoder();
const view = b => new DataView(b.buffer,b.byteOffset,b.byteLength);
const unhex = s => Uint8Array.from(s.match(/../g),n=>parseInt(n,16));
const hex = a => Array.from(a,n=>n.toString(16).padStart(2,"0")).join("");
const exact = (a,b) => a.length===b.length && a.every((n,i)=>n===b[i]);
const unbase64 = value => Uint8Array.from(atob(value),ch=>ch.charCodeAt(0));
const fixedKeyHash="159e49617f661c59f98748d7ab6fa168df0af64f12ac14adf87eec64c535e14a";

export async function key(raw) {
  return globalThis.crypto.subtle.importKey("raw",raw,"AES-CBC",false,["encrypt"]);
}
export async function cbc(k,data) {
  const encrypted=await globalThis.crypto.subtle.encrypt({name:"AES-CBC",iv:new Uint8Array(16)},k,data);
  return new Uint8Array(encrypted,0,data.length);
}
function doubleBlock(data) {
  const copy=data.slice();
  for(let i=0;i<16;i++) copy[i]=(data[i]<<1)|(data[i+1]>>>7);
  if(data[0]&128)copy[15]^=0x87;
  return copy;
}
export async function cmac(raw,data) {
  const k=await key(unhex(raw)), k1=doubleBlock(await cbc(k,new Uint8Array(16)));
  const aligned=data.length!==0 && data.length%16===0, sub=aligned?k1:doubleBlock(k1);
  const block=new Uint8Array(Math.max(16,Math.ceil(data.length/16)*16));
  block.set(data);
  if(!aligned)block[data.length]=0x80;
  for(let i=0;i<16;i++)block[block.length-16+i]^=sub[i];
  return (await cbc(k,block)).slice(-16);
}

async function* encryptedChunks(image, license, metadata, {signal,progress=()=>{}}={}) {
  if(![2048,2352].includes(metadata.stride) || image.size%metadata.stride!==0 || image.size>9*1024**3)
    throw Error("Expected a complete PS2 DVD ISO or raw 2352-byte PS2 CD");
  if(!exact(await digest("SHA-256",license),unhex(fixedKeyHash))) throw Error("Select the 16-byte ps2.key for PS2U10000");
  const subtle=globalThis.crypto.subtle;
  const [dataKey,metaKey]=await Promise.all(["1017823463f468c1aa41d700b140f257","389dcba5203c8159ecf94c9393164cc9"]
    .map(async material=>key(await cbc(await key(unhex(material)),license))));
  const header=new Uint8Array(segment), h=view(header);
  h.setUint32(0,0x50533200);h.setUint32(4,0x00010001);h.setUint32(8,2);h.setUint32(12,1);
  header.set(encoding.encode(placeholderId),16);
  header.set(encoding.encode("PS3 Disc Studio"),64);
  const name=new Uint8Array(48+"ISO.BIN.ENC".length);
  name.set(header.subarray(16,64));name.set(encoding.encode("ISO.BIN.ENC"),48);
  header.set(await cmac("9b515feacf75064981aa604d91a54e97",name),80);
  header.set(await cmac("195cb90e6046e99b6b166f3cdb0ca6ec",header.subarray(0,96)),96);
  const limgAt=Math.ceil(image.size/segment)*segment, length=limgAt+segment;
  h.setUint32(132,segment);h.setBigUint64(136,BigInt(length));
  const limg=new Uint8Array(segment), lv=view(limg);
  lv.setUint32(0,0x4c494d47);lv.setUint32(4,metadata.stride===2048?1:2);
  lv.setUint32(8,image.size/metadata.stride);lv.setUint32(12,metadata.stride);
  yield header;
  const blocks=length/segment;
  for(let base=0;base<blocks;base+=512){
    signal?.throwIfAborted();
    const n=Math.min(512,blocks-base), at=base*segment;
    const input=new Uint8Array(n*segment);
    if(at<image.size)input.set(new Uint8Array(await image.slice(at,at+n*segment).arrayBuffer()));
    if(at+n*segment===length) input.set(limg,input.length-segment);
    const meta=new Uint8Array(segment), m=view(meta);
    for(let j=0;j<n;j+=16){
      signal?.throwIfAborted();
      await Promise.all(Array.from({length:Math.min(n-j,16)},(_,k)=>j+k).map(async i=>{
        const item=input.subarray(i*segment,(i+1)*segment);
        item.set(await cbc(dataKey,item));
        meta.set(new Uint8Array(await subtle.digest("SHA-1",item)),i*32);
        m.setUint32(i*32+20,base+i);
      }));
    }
    yield await cbc(metaKey,meta);
    yield input;
    progress("enc",(base+n)/blocks);
  }
}
export async function encryptPs2(image,license,metadata,write,options) {
  for await(const block of encryptedChunks(image,license,metadata,options))await write(block);
}
async function digest(algorithm, data) {
  return new Uint8Array(await globalThis.crypto.subtle.digest(algorithm,data));
}
export function editTitle(source,title) {
  return editPs2Field(source,"TITLE",title);
}
export function editPs2Field(source,field,value) {
  const buf=source.slice(), v=view(buf), names=v.getUint32(8,true), data=v.getUint32(12,true);
  for(let i=0;i<v.getUint32(16,true);i++){
    const p=20+16*i, at=names+v.getUint16(p,true);
    if(new TextDecoder().decode(buf.subarray(at,at+field.length+1))!==field+"\0")continue;
    const capacity=v.getUint32(p+8,true), position=data+v.getUint32(p+12,true);
    if(capacity<2 || position+capacity>buf.length)throw Error("Invalid title field in placeholder");
    const str=encoding.encode(value);
    let n=Math.min(str.length,capacity-1);
    while(n>0 && n<str.length && (str[n]&0xc0)===0x80)n--;
    buf.fill(0,position,position+capacity);buf.set(str.subarray(0,n),position);v.setUint32(p+4,n+1,true);
    break;
  }
  return buf;
}

const cardNames=["USRDIR/SAVEDATA/SCEVMC0.VME","USRDIR/SAVEDATA/SCEVMC1.VME"];
async function checkCard(data){
  if(data.length!==8667136||hex(await digest("SHA-256",data))!=="f522f4c4fd2c7888e68515a3b76a16d3897f16de9156e79d988c2c0c9dad8013")throw Error("PS2 VMC integrity");
}
export async function verifyPs2Cards(parsed){
  for(const name of cardNames){
    const entries=parsed.entries.filter(e=>e.name===name);
    if(entries.length!==1||entries[0].size!==8667136)throw Error(name);
    await checkCard(await parsed.readEntry(entries[0]));
  }
}
async function installCards(list){
  const stream=new Blob([unbase64(blankVmc)]).stream().pipeThrough(new DecompressionStream("gzip"));
  const bytes=new Uint8Array(await new Response(stream).arrayBuffer());
  await checkCard(bytes);
  const card=new Blob([bytes]);
  list.set("USRDIR/SAVEDATA",null);
  for(const name of cardNames)list.set(name,card);
}

export async function preparePs2(options) {
  const {template,image,icon,background,removeIcon,removeBackground} = options;
  const input=await disc(image);
  if(input.platform!=="PS2")throw Error("This image is not a recognized PS2 disc");
  const roots=new Set(["PARAM.SFO","ICON0.PNG","PIC0.PNG","PIC1.PNG","PIC2.PNG","PS3LOGO.DAT","USRDIR/ISO.BIN.EDAT"]);
  const list=new Map();
  const title=optionTitle(options.title,image.name);
  function asset(name,contents){
    list.set(name,new Blob([name==="PARAM.SFO"?editTitle(contents,title):contents]));
  }
  if(template){
    if(template.size>24*1024*1024)throw Error("Select the small PS2 Classics Placeholder R3 package");
    const source=await pkg(template);
    if(source.contentId!==placeholderId || source.fields.TITLE_ID!=="PS2U10000" || source.fields.CATEGORY!=="2P")
      throw Error("Select a PS2 Classics Placeholder package (PS2U10000)");
    for(const e of source.entries){
      const name=e.name.replace(/^\/+/,"");
      if(roots.has(name))asset(name,await source.readEntry(e));
    }
  }else{
    for(const [name,contents] of Object.entries(ps2Defaults.entries))asset(name,unbase64(contents));
  }
  if(!list.has("USRDIR/ISO.BIN.EDAT") || !list.has("PARAM.SFO")) throw Error("Incomplete PS2 Classics template");
  for(const [name,art,remove,width,height] of [["ICON0.PNG",icon,removeIcon,320,176],["PIC1.PNG",background,removeBackground,1920,1080]]){
    if(remove)list.delete(name);
    else if(art){
      const limits=view(new Uint8Array(await art.slice(0,24).arrayBuffer()));
      if(limits.byteLength!==24 || limits.getUint32(0)!==0x89504e47 || limits.getUint32(4)!==0x0d0a1a0a ||
        limits.getUint32(12)!==0x49484452 || !limits.getUint32(16) || !limits.getUint32(20) ||
        limits.getUint32(16)>width || limits.getUint32(20)>height || art.size>16*1024*1024)
        throw Error(name+" requires PNG up to "+width+" × "+height);
      list.set(name,art);
    }
  }
  const config=options.config??await gameConfig(input.serial,options.signal);
  if(!config)throw Error('Missing CONFIG');
  {
    if(config.size<64 || config.size>1024*1024)throw Error("Invalid encrypted CONFIG size");
    const header=new Uint8Array(await config.slice(0,64).arrayBuffer());
    if(view(header).getUint32(0)!==0x50533200 || new TextDecoder().decode(header.subarray(16,52))!==placeholderId)
      throw Error("CONFIG must be encrypted for PS2U10000");
    list.set("USRDIR/CONFIG",config);
  }
  list.set("USRDIR",null);
  await installCards(list);
  list.set("USRDIR/PS3DISC.JSON",new Blob([JSON.stringify({serial:input.serial,version:input.version})]));
  return {input,list,title};
}
function optionTitle(title,name) {
  return title?.trim() || name.replace(/\.[^.]+$/,"");
}

export async function makePs2Pkg(options,prepared,crypt,stage,output,notifications) {
  const {image,license}=options;
  const {input,list}=prepared;
  const identity=await ps2Identity(image,list.get("USRDIR/CONFIG"),crypt,notifications);
  const param=new Uint8Array(await list.get("PARAM.SFO").arrayBuffer());
  const items=new Map(list);
  items.set("PARAM.SFO",new Blob([editPs2Field(param,"TITLE_ID",identity.titleId)]));
  if(license && license.size!==16)throw Error("ps2.key must contain 16 bytes");
  const key=license?new Uint8Array(await license.arrayBuffer()):unbase64(ps2Defaults.key);
  let enc;
  if(stage){
    await encryptPs2(image,key,input,chunk=>stage.write(chunk),notifications);
    enc=await stage.finish();
  }else{
    const segments=Math.ceil(image.size/segment)+1;
    enc={
      size:(1+segments+Math.ceil(segments/512))*segment,
      chunks:()=>encryptedChunks(image,key,input,{signal:notifications?.signal})
    };
  }
  const entries=[...items,["USRDIR/ISO.BIN.ENC",enc]].map(([name,file])=>({name,file}));
  entries.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
  await buildDebugPkg(entries,identity.contentId,4,crypt,chunk=>output.write(chunk),notifications);
  return await output.finish();
}

export async function ps2Identity(image,config,crypt,{signal,progress=()=>{}}={}) {
  crypt.start();
  const size=4*1024*1024;
  for(let at=0;at<image.size;at+=size){
    signal?.throwIfAborted();
    crypt.add(new Uint8Array(await image.slice(at,at+size).arrayBuffer()));
    progress("identify",Math.min(1,(at+size)/image.size));
  }
  if(config)crypt.add(new Uint8Array(await config.arrayBuffer()));
  const hash=crypt.finish(), v=view(hash);
  const titleId="QX"+String.fromCharCode(65+hash[4]%26,65+hash[5]%26)+String(v.getUint32(0)%100000).padStart(5,"0");
  return {titleId,contentId:"UP0000-"+titleId+"_00-PS2CLASSICS00000"};
}

import {configs,defaultConfig} from "./ps2-configs.mjs";

async function verifyConfig(bytes,hash){
  const prefix=encoding.encode("blob "+bytes.length+"\0");
  const data=new Uint8Array(prefix.length+bytes.length);
  data.set(prefix);data.set(bytes,prefix.length);
  if(hex(await digest("SHA-1",data))!==hash)throw Error("CONFIG integrity");
  return new Blob([bytes]);
}
export async function gameConfig(id,signal){
  signal?.throwIfAborted();
  const matched=Object.hasOwn(configs,id)?configs[id]:null;
  const name=(id??"").replace(/^([A-Z]{4})-(\d{3})(\d{2})$/,"$1_$2.$3")+".ENC";
  const record=matched??defaultConfig;
  if(record && typeof DecompressionStream==="function"){
    const stream=new Blob([unbase64(record[0])]).stream().pipeThrough(new DecompressionStream("gzip"));
    const bytes=new Uint8Array(await new Response(stream).arrayBuffer());
    if(bytes.length!==3*segment)throw Error("CONFIG size");
    const license=unbase64(ps2Defaults.key);
    let offset=segment;
    for(const material of ["389dcba5203c8159ecf94c9393164cc9","1017823463f468c1aa41d700b140f257"]){
      const k=await key(await cbc(await key(unhex(material)),license));
      bytes.set(await cbc(k,bytes.subarray(offset,offset+segment)),offset);
      offset+=segment;
    }
    return verifyConfig(bytes,record[1]);
  }
  if(!matched)throw Error('CONFIG · DecompressionStream');
  const expected=matched[1];
  if(!expected)return;
  const response=await fetch("https://raw.githubusercontent.com/aldostools/webMAN-MOD/master/_Projects_/updater/PS2CONFIG/USRDIR/CONFIG/ENC/"+name,{signal});
  if(!response.ok)throw Error("CONFIG "+id+" · HTTP "+response.status);
  return verifyConfig(new Uint8Array(await response.arrayBuffer()),expected);
}

