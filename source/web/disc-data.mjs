import {writeSfo} from "./retro.mjs";
import {buildDebugPkg} from "./build-pkg.mjs";

export async function buildDiscData(chosen,title,art,crypt,output,notifications){
  const {result,file}=chosen;
  if(result.platform!=="PSP")throw Error("PSP only");
  const disc=file,path="USRDIR/PSPISO/game.iso";
  const entries=new Map([["USRDIR",null],["USRDIR/PSPISO",null],[path,disc]]);
  crypt.start();
  for(const [name,blob] of entries){
    if(!blob)continue;
    crypt.add(new TextEncoder().encode(name+"|"+blob.size+"|"));
    for(let offset=0;offset<blob.size;offset+=4194304){
      notifications.signal.throwIfAborted();
      crypt.add(new Uint8Array(await blob.slice(offset,offset+4194304).arrayBuffer()));
      if(blob===disc)notifications.progress("identify",Math.min(1,(offset+4194304)/disc.size));
    }
  }
  const hash=crypt.finish();
  const id="QP"+String.fromCharCode(65+hash[4]%26,65+hash[5]%26)+String(new DataView(hash.buffer,hash.byteOffset).getUint32(0)%100000).padStart(5,"0");
  const suffix=Array.from(hash.slice(6,14),n=>n.toString(16).padStart(2,"0")).join("").toUpperCase();
  const cid="UP0001-"+id+"_00-"+suffix;
  entries.set("PARAM.SFO",new Blob([writeSfo(title,id,true)]));
  entries.set("USRDIR/PS3DISC.JSON",new Blob([JSON.stringify({serial:result.serial??result.fields?.DISC_ID,version:result.version??result.fields?.DISC_VERSION})]));
  if(art.icon)entries.set("ICON0.PNG",art.icon);
  if(art.background)entries.set("PIC1.PNG",art.background);
  const list=[...entries].map(([name,file])=>({name,file}));
  await buildDebugPkg(list,cid,5,crypt,part=>output.write(part),notifications);
  return {id,cid,path:"/dev_hdd0/game/"+id+"/"+path,pkg:await output.finish()};
}
