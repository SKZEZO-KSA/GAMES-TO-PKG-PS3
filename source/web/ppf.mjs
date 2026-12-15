const decode = a => new TextDecoder().decode(a);
const same = (a,b) => a.length===b.length && a.every((value,i)=>b[i]===value);

export async function applyPpf(image,patch,signal) {
  if(patch.size<56 || patch.size>64*1024*1024)throw Error("Invalid or oversized PPF file");
  const bytes=new Uint8Array(await patch.arrayBuffer());
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const version={"PPF10":1,"PPF20":2,"PPF30":3}[decode(bytes.subarray(0,5))];
  if(!version || bytes[5]!==version-1)throw Error("Unsupported PPF signature or method");
  let offset=56, checkAt, checkOffset, undo=false, end=bytes.length;
  if(version===2){
    if(end<1084 || image.size!==v.getUint32(56,true))throw Error("PPF2 source image size does not match");
    checkAt=60;checkOffset=0x9320;offset=1084;
  }
  if(version===3){
    if(end<60 || bytes[56]>1 || bytes[57]>1 || bytes[58]>1)throw Error("Invalid PPF3 header");
    undo=Boolean(bytes[58]);offset=60;
    if(bytes[57]){checkAt=60;checkOffset=bytes[56]?0x80a0:0x9320;offset=1084;}
  }
  if(offset>end)throw Error("Truncated PPF validation data");
  if(checkAt!==undefined){
    const original=new Uint8Array(await image.slice(checkOffset,checkOffset+1024).arrayBuffer());
    if(!same(bytes.subarray(checkAt,checkAt+1024),original))throw Error("PPF validation block does not match this disc revision");
  }
  if(version>=2){
    const width=version===3?2:4, tail=end-width;
    const marker="@END_FILE_ID.DIZ", begin="@BEGIN_FILE_ID.DIZ";
    if(decode(bytes.subarray(tail-marker.length,tail))===marker){
      const length=width===2?v.getUint16(tail,true):v.getUint32(tail,true);
      const beginAt=tail-marker.length-length-begin.length;
      if(beginAt<offset || decode(bytes.subarray(beginAt,beginAt+begin.length))!==begin)
        throw Error("Invalid PPF credits footer");
      end=beginAt;
    }
  }
  const records=[], size=version===3?8:4;
  while(offset<end){
    signal?.throwIfAborted();
    if(offset+size+1>end || records.length>=150000)throw Error("Truncated or oversized PPF record table");
    const address=version===3?Number(v.getBigUint64(offset,true)):v.getUint32(offset,true);
    const length=bytes[offset+size];
    offset+=size+1;
    if(!length || !Number.isSafeInteger(address) || address>image.size-length || offset+length*(undo?2:1)>end)
      throw Error("PPF record extends beyond its source or patch");
    records.push({start:address,end:address+length,at:offset,order:records.length});
    offset+=length*(undo?2:1);
  }
  if(!records.length)throw Error("PPF has no changes");
  records.sort((a,b)=>a.start-b.start || a.order-b.order);
  const output=[];
  let written=0;
  for(let i=0;i<records.length;){
    signal?.throwIfAborted();
    const first=records[i].start;
    let last=records[i].end, j=i+1;
    while(j<records.length && (records[j].start<=last || records[j].start-last<=64 && last-first<1024*1024)){
      last=Math.max(last,records[j].end);j++;
    }
    const section=new Uint8Array(await image.slice(first,last).arrayBuffer());
    for(const r of records.slice(i,j).sort((a,b)=>a.order-b.order))
      section.set(bytes.subarray(r.at,r.at+r.end-r.start),r.start-first);
    if(written<first)output.push(image.slice(written,first));
    output.push(section);
    written=last;i=j;
  }
  if(written<image.size)output.push(image.slice(written));
  return {image:new File(output,image.name),version,verified:checkAt!==undefined};
}

