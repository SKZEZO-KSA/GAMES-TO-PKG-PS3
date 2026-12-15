const max=64*1024**2;
const text=b=>new TextDecoder("ascii").decode(b);
const crcTable=Uint32Array.from({length:256},(_,i)=>{
  for(let bit=0;bit<8;bit++)i=(i>>>1)^(i&1?0xedb88320:0);
  return i>>>0;
});
function crc(data){
  let c=0xffffffff;
  for(const n of data)c=crcTable[(c^n)&255]^(c>>>8);
  return (c^0xffffffff)>>>0;
}
function ips(source,patch){
  let p=5, size=source.length, final, ended=false;
  const records=[], v=new DataView(patch.buffer,patch.byteOffset,patch.length);
  while(p+3<=patch.length){
    if(text(patch.subarray(p,p+3))==="EOF"){
      p+=3;ended=true;
      if(patch.length-p===3)final=(patch[p]<<16)|(patch[p+1]<<8)|patch[p+2];
      else if(patch.length!==p)throw Error("Invalid IPS footer");
      break;
    }
    if(p+5>patch.length)throw Error("Truncated IPS record");
    const at=(patch[p]<<16)|(patch[p+1]<<8)|patch[p+2];
    let n=v.getUint16(p+3);p+=5;
    let item;
    if(!n){
      if(p+3>patch.length)throw Error("Truncated IPS RLE");
      n=v.getUint16(p);item={at,n,fill:patch[p+2]};p+=3;
    }else{
      if(p+n>patch.length)throw Error("Truncated IPS data");
      item={at,n,bytes:patch.subarray(p,p+n)};p+=n;
    }
    size=Math.max(size,at+n);records.push(item);
  }
  if(!ended || (final??size)>max)throw Error("Invalid IPS output");
  const out=new Uint8Array(final??size);out.set(source.subarray(0,out.length));
  for(const r of records)if(r.at<out.length){
    if(r.bytes)out.set(r.bytes.subarray(0,out.length-r.at),r.at);
    else out.fill(r.fill,r.at,Math.min(out.length,r.at+r.n));
  }
  return out;
}
function bps(source,patch){
  const v=new DataView(patch.buffer,patch.byteOffset,patch.length), end=patch.length-12;
  if(end<7 || v.getUint32(end,true)!==crc(source) || v.getUint32(end+8,true)!==crc(patch.subarray(0,patch.length-4)))
    throw Error("BPS checksum mismatch for the source ROM or patch");
  let p=4;
  function integer(){
    let n=0, shift=1;
    while(p<end){
      const b=patch[p++];n+=(b&127)*shift;
      if(n>0x40000000)throw Error("BPS integer exceeds limit");
      if(b&128)return n;
      shift*=128;n+=shift;
    }
    throw Error("Truncated BPS number");
  }
  if(integer()!==source.length)throw Error("BPS source size mismatch");
  const target=integer(), notes=integer();p+=notes;
  if(target>max || p>end)throw Error("Invalid BPS target");
  const out=new Uint8Array(target);
  let at=0, sourceCursor=0,targetCursor=0;
  const delta=n=>(n&1?-1:1)*(n>>>1);
  while(at<target){
    const code=integer(), type=code&3,n=(code>>>2)+1;
    if(at+n>target)throw Error("BPS record exceeds target");
    if(type===0){
      if(at+n>source.length)throw Error("BPS read exceeds source");
      out.set(source.subarray(at,at+n),at);
    }else if(type===1){
      if(p+n>end)throw Error("Truncated BPS literal");
      out.set(patch.subarray(p,p+n),at);p+=n;
    }else if(type===2){
      sourceCursor+=delta(integer());
      if(sourceCursor<0||sourceCursor+n>source.length)throw Error("Invalid BPS source offset");
      out.set(source.subarray(sourceCursor,sourceCursor+n),at);sourceCursor+=n;
    }else{
      targetCursor+=delta(integer());
      if(targetCursor<0||targetCursor>=at)throw Error("Invalid BPS target offset");
      for(let i=0;i<n;i++)out[at+i]=out[targetCursor++];
    }
    at+=n;
  }
  if(p!==end || crc(out)!==v.getUint32(end+4,true))throw Error("BPS target checksum mismatch");
  return out;
}
export async function patchRom(rom,file){
  if(rom.size>max || file.size>max || file.size<8)throw Error("Invalid ROM patch size");
  const source=new Uint8Array(await rom.arrayBuffer()), patch=new Uint8Array(await file.arrayBuffer());
  const magic=text(patch.subarray(0,5));
  const output=magic==="PATCH"?ips(source,patch):magic.startsWith("BPS1")?bps(source,patch):null;
  if(!output)throw Error("Expected an IPS or BPS patch");
  return new File([output],rom.name);
}

