import {writeSfo} from "./retro.mjs";
import {buildDebugPkg} from "./build-pkg.mjs";

export async function buildDiscData(chosen,title,art,crypt,output,notifications,dsBoot){
  const {result,file}=chosen;
  if(dsBoot){
    await validateDS(file);
  }else if(result.platform!=="PSP")throw Error("PSP only");
  const disc=file,path=dsBoot?"USRDIR/game.nds":"USRDIR/PSPISO/game.iso";
  const entries=new Map([["USRDIR",null],["USRDIR/PSPISO",null],[path,disc]]);
  if(dsBoot){
    entries.delete("USRDIR/PSPISO");
    entries.set("USRDIR/EBOOT.BIN",dsBoot);
  }
  crypt.start();
  for(const [name,blob] of entries){
    if(blob!==disc)continue;
    crypt.add(new TextEncoder().encode(name+"|"+blob.size+"|"));
    for(let offset=0;offset<blob.size;offset+=4194304){
      notifications.signal.throwIfAborted();
      crypt.add(new Uint8Array(await blob.slice(offset,offset+4194304).arrayBuffer()));
      if(blob===disc)notifications.progress("identify",Math.min(1,(offset+4194304)/disc.size));
    }
  }
  const hash=crypt.finish();
  const id=(dsBoot?"NU":"QP")+String.fromCharCode(65+hash[4]%26,65+hash[5]%26)+String(new DataView(hash.buffer,hash.byteOffset).getUint32(0)%100000).padStart(5,"0");
  const suffix=Array.from(hash.slice(6,14),n=>n.toString(16).padStart(2,"0")).join("").toUpperCase();
  const cid="UP0001-"+id+"_00-"+suffix;
  entries.set("PARAM.SFO",new Blob([writeSfo(title,id,!dsBoot)]));
  if(!dsBoot)entries.set("USRDIR/PS3DISC.JSON",new Blob([JSON.stringify({serial:result.serial??result.fields?.DISC_ID,version:result.version??result.fields?.DISC_VERSION})]));
  if(art.icon)entries.set("ICON0.PNG",art.icon);
  if(art.background)entries.set("PIC1.PNG",art.background);
  const list=[...entries].map(([name,file])=>({name,file}));
  await buildDebugPkg(list,cid,5,crypt,part=>output.write(part),notifications);
  return {id,cid,path:"/dev_hdd0/game/"+id+"/"+path,pkg:await output.finish()};
}

async function validateDS(file){
  const header=new DataView(await file.slice(0,512).arrayBuffer());
  if(header.byteLength<512||file.size>536870912)throw Error("dsError");
  for(const offset of [32,48]){
    const start=header.getUint32(offset,true),size=header.getUint32(offset+12,true);
    if(start<512||!size||start+size>file.size)throw Error("dsError");
    if(offset===32&&start>=16384&&start<32768){
      const block=new DataView(await file.slice(start,start+8).arrayBuffer());
      if(block.byteLength!==8||[0,4].some(i=>![0,0xe7ffdeff].includes(block.getUint32(i,true))))throw Error("dsError");
    }
  }
}
