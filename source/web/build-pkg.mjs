const bytes = new TextEncoder();
const blockSize = 1024 * 1024;
const aligned = n => Math.ceil(n / 16) * 16;
const dataView = a => new DataView(a.buffer, a.byteOffset, a.byteLength);
const word = n => { const a = new Uint8Array(4); dataView(a).setUint32(0,n); return a; };
function join(parts) {
  const out = new Uint8Array(parts.reduce((total,p)=>total+p.length,0));
  let position=0;
  for(const p of parts){out.set(p,position);position+=p.length;}
  return out;
}

export async function loadPkgCrypto(binary) {
  const {instance} = await WebAssembly.instantiate(binary);
  const {memory,buffer,hash_start,hash_update,hash_final,pkg_xor}=instance.exports;
  const scratch=new Uint8Array(memory.buffer,buffer(),blockSize);
  return {
    start:hash_start,
    add(data){
      for(let offset=0;offset<data.length;offset+=blockSize){
        const chunk=data.subarray(offset,offset+blockSize);
        scratch.set(chunk); hash_update(chunk.length);
      }
    },
    finish(){
      const p=hash_final();
      return new Uint8Array(memory.buffer,p,20).slice();
    },
    xor(data,key,offset){
      const v=dataView(key);
      for(let i=0;i<data.length;i+=blockSize){
        const chunk=data.subarray(i,i+blockSize), start=offset+BigInt(i), counter=start>>4n;
        scratch.set(chunk);
        pkg_xor(chunk.length,Number(start&15n),Number((counter>>32n)&0xffffffffn),Number(counter&0xffffffffn),
          v.getUint32(0),v.getUint32(4),v.getUint32(8),v.getUint32(12));
        chunk.set(scratch.subarray(0,chunk.length));
      }
      return data;
    }
  };
}

export async function buildDebugPkg(entries, cid, type, crypt, write, {signal,progress=()=>{}}={}) {
  const names=entries.map(e=>bytes.encode(e.name));
  const tableSize=entries.length*32+names.reduce((sum,n)=>sum+aligned(n.length),0);
  if(!entries.length || tableSize>blockSize) throw Error("Invalid PKG file table");
  const table=new Uint8Array(tableSize), t=dataView(table);
  let nameAt=entries.length*32, total=tableSize;
  for(const [i,e] of entries.entries()){
    const at=i*32, length=e.file?.size??0;
    t.setUint32(at,nameAt);t.setUint32(at+4,names[i].length);
    t.setBigUint64(at+8,BigInt(total));t.setBigUint64(at+16,BigInt(length));
    t.setUint32(at+24,e.file?(e.name==="USRDIR/EBOOT.BIN"?0x80000001:0x80000003):0x80000004);
    table.set(names[i],nameAt);
    nameAt+=aligned(names[i].length);total+=aligned(length);
  }
  const dataSize=new Uint8Array(8);dataView(dataSize).setBigUint64(0,BigInt(total));
  const pairs=[[1,word(3)],[2,word(type)],[3,word(14)],[4,dataSize],[5,word(0x10610000)]];
  const rawMeta=join(pairs.map(([tag,data])=>join([word(tag),word(data.length),data])));
  const meta=new Uint8Array(aligned(rawMeta.length)); meta.set(rawMeta);
  const offset=256+meta.length;
  const header=new Uint8Array(128), h=dataView(header);
  h.setUint32(0,0x7f504b47);h.setUint32(4,1);h.setUint32(8,192);
  h.setUint32(12,pairs.length);h.setUint32(16,meta.length+64);h.setUint32(20,entries.length);
  h.setBigUint64(24,BigInt(offset+total+96));h.setBigUint64(32,BigInt(offset));h.setBigUint64(40,BigInt(total));
  const dataBytes=entries.reduce((sum,e)=>sum+(e.file?.size??0),0);
  async function visit(fn,phase){
    let done=0;
    for(const {file} of entries){
      if(!file)continue;
      if(file.chunks){
        let read=0;
        for await(const chunk of file.chunks()){
          signal?.throwIfAborted();
          read+=chunk.length;
          if(read>file.size)throw Error("Package entry exceeded its declared size");
          await fn(chunk);
          done+=chunk.length;
          progress(phase,done/Math.max(1,dataBytes));
          await new Promise(r=>setTimeout(r,0));
        }
        if(read!==file.size)throw Error("Package entry was incomplete");
      }else{
        for(let p=0;p<file.size;p+=blockSize){
          signal?.throwIfAborted();
          const chunk=new Uint8Array(await file.slice(p,p+blockSize).arrayBuffer());
          await fn(chunk);
          done+=chunk.length;
          if(p%(8*blockSize)===0){progress(phase,done/Math.max(1,dataBytes));await new Promise(r=>setTimeout(r,0));}
        }
      }
      if(phase==="pkg")await fn(new Uint8Array(aligned(file.size)-file.size));
    }
  }
  crypt.start();
  await visit(chunk=>crypt.add(chunk),"hash");
  crypt.add(header);crypt.add(table);
  const seed=crypt.finish().slice(0,16);
  header.set(bytes.encode(cid),48);header.set(seed,96);
  header.set(crypt.xor(new Uint8Array(16),seed,0xffffffffffffffffn*16n),112);
  const sha=async a=>new Uint8Array(await globalThis.crypto.subtle.digest("SHA-1",a)).slice(3,19);
  const hd=await sha(header), md=await sha(meta);
  const mp=crypt.xor(new Uint8Array(48),md,0n), hp=crypt.xor(mp.slice(),hd,0n);
  await write(join([header,hd,hp,meta,md,mp]));
  await write(crypt.xor(table,seed,0n));
  let position=BigInt(tableSize);
  await visit(async chunk=>{
    if(!chunk.length)return;
    await write(crypt.xor(chunk,seed,position));
    position+=BigInt(chunk.length);
  },"pkg");
  await write(new Uint8Array(96));
  progress("pkg",1);
}

