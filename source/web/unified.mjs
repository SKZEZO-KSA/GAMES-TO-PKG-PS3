import {supportsPop,buildPop} from "./pop.mjs";
import {message} from "./languages.mjs";
import {decodeArtwork,getArtwork,artChoices} from "./cover-urls.mjs";
import {prepareRetroSelf} from "./retro-self.mjs";
import {discTitles} from "./titles.mjs";
import {pkg,cue,inspect} from "./core.mjs";
import {preparePs2,makePs2Pkg,verifyPs2Cards} from "./ps2-build.mjs";
import {buildDiscData} from "./disc-data.mjs";
import {buildRetroPkg} from "./retro.mjs";
import {loadPkgCrypto} from "./build-pkg.mjs";
import {storage} from "./local-storage.mjs";

const labels={
  ar:{batch:"تحويل الكل",start:"إنشاء PKG",download:"تنزيل PKG",cancel:"إلغاء",discard:"تحرير المساحة",folder:"اختيار مجلد للحفظ",compat:"توافق PS2",
    prep:"جارٍ التحضير…",identify:"تحديد معرّف التثبيت",enc:"تشفير القرص",hash:"فحص الملفات",pkg:"كتابة الحزمة",done:"الحزمة جاهزة",
    secure:"افتح الصفحة عبر HTTPS أو متصفح يدعم التشفير المحلي.",cancelled:"أُلغي التحويل",
    cue:"اختر CUE مع ملفات BIN التابعة له.",ps2Cue:"اختر ISO أو BIN لقرص PS2، أو CUE بمسار واحد يبدأ من 00:00:00.",
    art:"الصورة كبيرة أو غير صالحة.",failed:"تعذّر إنشاء الحزمة"},
  en:{batch:"Convert all",start:"Build PKG",download:"Download PKG",cancel:"Cancel",discard:"Free storage",folder:"Choose output folder",compat:"PS2 compatibility",
    prep:"Preparing…",identify:"Calculating install ID",enc:"Encrypting disc",hash:"Checking files",pkg:"Writing package",done:"Package ready",
    secure:"Use HTTPS or a browser with local cryptography.",cancelled:"Conversion cancelled",
    cue:"Select the CUE and its BIN track files.",ps2Cue:"Choose a PS2 ISO, BIN, or single-track CUE starting at 00:00:00.",
    art:"The image is too large or invalid.",failed:"Could not build the package"}
};
const el=id=>document.getElementById(id), form=el("unified-form");
function t(key){
  const lang=document.documentElement.lang;
  if(key==="download")return message(lang,key)+" PKG";
  return message(lang,key)??labels[lang]?.[key]??labels.en[key];
}
const field=name=>form.elements.namedItem(name);
let selection, controller, resultFiles, downloadUrl, directory;
function modeOf({platform,core,entries,fields}) {
  if(platform==="PS3 PKG"&&fields?.CATEGORY==="GD"&&entries?.some(e=>e.name==="USRDIR/PSXISO/game.bin"))return "repair";
  return platform==="Nintendo DS"?"nds":platform==="PSP"?"psp":platform==="PS2"?"ps2":platform==="PS1"?"ps1":core?"retro":null;
}
function usePop(info,file,files=[]){
 const sbi=file?.name.replace(/\.[^.]+$/,".sbi").toLowerCase();
 return supportsPop(info)&&!files.some(f=>f.name.toLowerCase()===sbi);
}
function render(){
  for(const node of form.querySelectorAll("[data-u]"))node.textContent=t(node.dataset.u);
}
window.addEventListener("ps3-language",render);
window.addEventListener("ps3-selection",({detail})=>{
  const mode=modeOf(detail.result);
  selection=mode?{...detail,mode}:undefined;
  form.hidden=!selection;
  el("batch").hidden=!(detail.files?.length>1);

  if(!selection && !detail.result.platform){
    controller?.abort();

    field("icon").value=field("background").value="";
    el("unified-folder").hidden=true;
    void discard();
    el("unified-status").textContent="";
  }
  render();
});
render();

async function asset(name,signal){
  const value=globalThis.ps3Assets?.[name];
  if(value)return Uint8Array.from(atob(value),c=>c.charCodeAt(0));
  const response=await fetch(new URL("./"+name,import.meta.url),{signal});
  if(!response.ok)throw Error("HTTP "+response.status+" · "+name);
  return new Uint8Array(await response.arrayBuffer());
}
async function picture(file,width,height){
  if(!file)return;
  if(file.size>12*1024**2)throw Error(t("art"));
  let bitmap;
  try{
    bitmap=await decodeArtwork(file);
    if(!bitmap.width || !bitmap.height || bitmap.width*bitmap.height>40*1024**2)throw Error(t("art"));
    const canvas=document.createElement("canvas");
    canvas.width=width;canvas.height=height;
    const scale=Math.min(width/bitmap.width,height/bitmap.height);
    const w=Math.round(bitmap.width*scale),h=Math.round(bitmap.height*scale);
    canvas.getContext("2d").drawImage(bitmap,(width-w)/2,(height-h)/2,w,h);
    return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error(t("art"))),"image/png"));
  }finally{bitmap?.close?.();}
}
function ps2Image({file,result}){
  if(!result.groups)return file;
  const [only]=result.groups;
  if(result.groups.length!==1 || !only ||
    only.lines.filter(line=>/^\s*TRACK\b/i.test(line)).length!==1 ||
    !only.lines.some(line=>/^\s*INDEX\s+01\s+00:00:00\s*$/i.test(line)))throw Error(t("ps2Cue"));
  return only.file;
}
function packageName(title){
  const name=title.replace(/[<>:"/\\|?*\x00-\x1f]/g,"_").trim().replace(/\.pkg$/i,"").slice(0,100).replace(/[. ]+$/,"");
  return (name||"Game")+".pkg";
}
async function discard(){
  if(downloadUrl)URL.revokeObjectURL(downloadUrl);
  downloadUrl=undefined;
  el("unified-download").hidden=el("unified-discard").hidden=true;
  const previous=resultFiles;
  resultFiles=undefined;
  await previous?.dispose();
}
el("unified-discard").onclick=()=>{void discard();el("unified-status").textContent="";};
el("unified-cancel").onclick=()=>controller?.abort();
el("unified-folder").onclick=async ()=>{
  try{
    directory=await globalThis.showDirectoryPicker({mode:"readwrite"});
    form.requestSubmit();
  }catch(error){if(error.name!=="AbortError")el("unified-status").textContent=error.message;}
};
form.onsubmit=async event=>{
  event.preventDefault();
  if(!selection || controller)return;
  const status=el("unified-status"), meter=el("unified-progress");
  if(!globalThis.crypto?.subtle){status.textContent=t("secure");return;}
  const chosen=selection;

  controller=new AbortController();
  const signal=controller.signal;
  const title=el("display-title").value.trim()||chosen.result.title||chosen.file.name.replace(/\.[^.]+$/,"");
  const button=el("unified-start");
  button.disabled=true;el("unified-cancel").hidden=false;
  el("unified-folder").hidden=true;
  meter.value=0;meter.hidden=false;status.textContent=t("prep");
  let job;
  try{
    await discard();
    const {output,check,mountPath,resources}=await convert(chosen,title,signal,status,meter,field("icon").files[0],field("background").files[0]);
    job=resources;
    resultFiles=job;
    downloadUrl=URL.createObjectURL(output);
    const link=el("unified-download");
    link.href=downloadUrl;
    link.download=packageName(title);
    link.hidden=el("unified-discard").hidden=false;
    link.click();
    status.dir="auto";status.textContent=[t("done"),check.contentId,mountPath].filter(Boolean).join(" · ");
  }catch(error){
    await job?.dispose();
    el("unified-folder").hidden=error.code!=="PS3_STORAGE_UNAVAILABLE"||typeof globalThis.showDirectoryPicker!=="function";
    status.textContent=signal.aborted?t("cancelled"):t("failed")+" · "+error.message;
  }finally{
    meter.hidden=true;el("unified-cancel").hidden=true;button.disabled=false;controller=undefined;
  }
};


async function convert(chosen,title,signal,status,meter,customIcon,customBackground){
  let job;
  try{
    const choices={...artChoices(chosen.file)};
    const [cover,scene]=await getArtwork(chosen.file,chosen.result);
    signal.throwIfAborted();
    const [icon,background,wasm]=await Promise.all([
      picture("ICON0" in choices?choices.ICON0:customIcon??chosen.result.cover??cover,320,176),
      picture("PIC1" in choices?choices.PIC1:customBackground??chosen.result.scene??scene,1920,1080),
      asset("pkg-crypto.wasm",signal)
    ]);
    const crypt=await loadPkgCrypto(wasm);
    if(chosen.mode==="repair"){
      const old=await pkg(chosen.file,crypto,crypt);
      const entry=ext=>old.entries.find(e=>e.name==="USRDIR/PSXISO/game."+ext);
      const bin=entry("bin"),cue=entry("cue");
      if(!cue||cue.size>1048576||bin.size>1000000000||entry("sbi"))throw Error(t("ps1Layout"));
      const track={name:"game.bin",size:bin.size,slice(start,end){return {async arrayBuffer(){
        return (await old.readPart(bin,start,Math.min(end,bin.size)-start)).slice().buffer;
      }}}};
      const file=new File([await old.readEntry(cue)],"game.cue"),files=[file,track];
      const result=await inspect(file,files);

      if(!supportsPop(result))throw Error(t("ps1Layout"));
      chosen={file,files,result,mode:"ps1"};
    }
    const art={icon,background,removeIcon:choices.ICON0===null,removeBackground:choices.PIC1===null};
    let output,expected,mountPath,expectedConfig;
    const progress=(phase,n)=>{
      meter.value=(phase==="identify"||phase==="audio")?n*.1:chosen.mode==="ps2"?(phase==="hash"?.1+.45*n:.55+.45*n):(phase==="hash"?n/2:(n+1)/2);
      status.textContent=t(phase)+" · "+Math.round(meter.value*100)+"%";
    };
    const pop=chosen.mode==="ps1";
    if(pop){
      if(!usePop(chosen.result,chosen.file,chosen.files))throw Error(t("ps1Layout"));
      const size=chosen.result.groups?.reduce((n,g)=>n+g.file.size,0)??chosen.file.size;
      job=await storage(size,true,{directory});
      if(icon)art.saveIcon=await picture(icon,80,80);
      const data=await buildPop(chosen,title,art,crypt,job.output,{signal,progress,stage:job.stage},await asset("ps3lzrc.wasm",signal));
      output=data.pkg;expected=data.id;
    }else if(chosen.mode==="ps2"){
      const image=ps2Image(chosen);
      const options={image,signal,title,...art};
      const prepared=await preparePs2(options);
      job=await storage(image.size,false,{directory});
      expectedConfig=prepared.list.get('USRDIR/CONFIG');
      output=await makePs2Pkg(options,prepared,crypt,null,job.output,{signal,progress});
      expected=null;
    }else if(chosen.mode==="nds"){
      const boot=new Blob([await asset("vendor/SalsaDS.BIN",signal)]);
      job=await storage(chosen.file.size+boot.size,false,{directory});
      try{
        const data=await buildDiscData(chosen,title,art,crypt,job.output,{signal,progress},boot);
        output=data.pkg;expected=data.id;
      }catch(e){if(e.message==="dsError")throw Error(t("dsError"));throw e;}
    }else if(chosen.mode==="psp"){
      const size=chosen.result.groups?.reduce((sum,g)=>sum+g.file.size,0)??chosen.file.size;
      job=await storage(size,false,{directory});

      const data=await buildDiscData(chosen,title,art,crypt,job.output,{signal,progress});
      output=data.pkg;
      expected=data.id;
      mountPath=data.path;
    }else{
      const launcher=new Blob([await asset("vendor/RetroXMB-Launcher.BIN",signal)]);
      const result=await buildRetroPkg({rom:chosen.file,launcher,companions:chosen.files,title,...art},crypt,{signal,progress});
      output=result.pkg;expected=result.id;
    }
    signal.throwIfAborted();
    const check=await pkg(output,globalThis.crypto,crypt);
    if(expected?(check.fields.TITLE_ID!==expected || !check.contentId.startsWith((pop?"UP9000-":"UP0001-")+expected+"_00-")):
      !(check.fields.CATEGORY==="2P" && /^QX[A-Z]{2}\d{5}$/.test(check.fields.TITLE_ID) && check.contentId.split("-")[1]?.startsWith(check.fields.TITLE_ID+"_")))
      throw Error("PKG verification failed");
    signal.throwIfAborted();

    for(const [name,source,actual,removed] of [
      ["ICON0.PNG",icon,check.image,art.removeIcon],["PIC1.PNG",background,check.background,art.removeBackground],
      ["CONFIG",expectedConfig,expectedConfig?await check.readEntry(check.entries.find(e=>e.name==="USRDIR/CONFIG")):undefined,false]
    ]){
      if(removed && actual)throw Error(name);
      if(!source)continue;
      const bytes=new Uint8Array(await source.arrayBuffer());
      if(actual?.length!==bytes.length || bytes.some((v,i)=>v!==actual[i]))throw Error("PKG · "+name);
    }
    const find=name=>check.entries.find(entry=>entry.name===name && entry.size>0);
    if(pop){
      const audioCount=chosen.result.groups?.reduce((n,g)=>n+g.lines.filter(l=>/^\s*TRACK\s+\d+\s+AUDIO\s*$/i.test(l)).length,0)??0;
      if(audioCount){
        const pbp=find("USRDIR/CONTENT/EBOOT.PBP");
        const table=new DataView((await check.readPart(pbp,98304+0xc00,16*audioCount)).slice().buffer);
        let end=0;
        for(let i=0;i<audioCount;i++){
          const at=table.getUint32(i*16,true),length=table.getUint32(i*16+4,true);
          if(!length||length%384||at<end||at+length+98304+1048576>pbp.size)throw Error("CDDA · "+(i+2));
          end=at+length;
        }
      }
      if(check.entries.some(e=>e.name.startsWith("USRDIR/PSXISO/"))||check.fields.BOOTABLE!==1||check.fields.CATEGORY!=="1P"||!find("USRDIR/CONTENT/EBOOT.PBP")||!find("USRDIR/ISO.BIN.DAT")||!find("USRDIR/ISO.BIN.EDAT"))throw Error("PS1 Classics");
    }else if(chosen.mode==="nds"){
      if(check.fields.CATEGORY!=="HG"||check.fields.BOOTABLE!==1||find("USRDIR/game.nds")?.size!==chosen.file.size||!find("USRDIR/EBOOT.BIN"))throw Error("SalsaDS PKG");
    }else if(chosen.mode==="retro"){
      const config=find("USRDIR/retroarch.cfg");
      const cfg=new TextDecoder().decode(await check.readEntry(config));
      const core=check.entries.find(e=>e.name.startsWith("USRDIR/cores/") && e.name.endsWith(".SELF"));
      const rom=check.entries.find(e=>e.name.startsWith("USRDIR/roms/"));
      for(const entry of [core,rom]){
        if(!entry?.size || !cfg.includes("/dev_hdd0/game/"+expected+"/"+entry.name+'"'))throw Error("RetroXMB path");
      }
      const executable=find("USRDIR/EBOOT.BIN");
      if(!executable || executable.size>4194304)throw Error("EBOOT.BIN");
      const bytes=await check.readEntry(executable);
      await prepareRetroSelf(new Blob([bytes]));
    }else if(chosen.mode==="ps2"){
      await verifyPs2Cards(check);
      if(!find("USRDIR/CONFIG") || !find("USRDIR/ISO.BIN.ENC") || !find("USRDIR/ISO.BIN.EDAT"))throw Error("PS2 Classics");
    }else if(check.fields.CATEGORY!=="GD" || !find(mountPath.split("/").slice(4).join("/"))){
      throw Error("Disc path");
    }
    const download=new File([output],packageName(title),{type:"application/octet-stream"});
    return {output:download,check,mountPath,resources:job};
  }catch(error){
    await job?.dispose();
    throw error;
  }
}

const completed=new Map();
function release(id){
  const item=completed.get(id);
  if(!item)return;
  completed.delete(id);
  URL.revokeObjectURL(item.url);
  item.row.remove();
  return item.resources?.dispose();
}
el("batch").onclick=async()=>{
  if(controller || !selection)return;
  const selected=selection, files=selected.files;
  const status=el("unified-status"),meter=el("unified-progress");

  const edited=el("display-title").value.trim();
  const icon=field("icon").files[0], background=field("background").files[0];
  controller=new AbortController();
  const signal=controller.signal;
  const list=el("batch-results");
  el("unified-cancel").hidden=false;
  el("batch").disabled=el("unified-start").disabled=true;
  meter.hidden=false;
  let success=0,failed=0;
  try{
    const tracks=new Set();
    for(const file of files.filter(f=>/\.cue$/i.test(f.name))){
      for(const group of await cue(file,files))tracks.add(group.file);
    }
    for(const file of files){
      if(/^(pak[1-9]\.pak|prboom\.wad)$/i.test(file.name))continue;
      if(signal.aborted)break;
      if(tracks.has(file) || /\.(ps3config|sbi|pkg|jpg|png|webp|ips|bps|ppf)$/i.test(file.name))continue;
      let built;
      try{
        status.textContent=file.name;
        const result=await inspect(file,files);
        const mode=modeOf(result);
        if(!mode)throw Error(t("unknown"));
        const current=file===selected.file;
        const title=(current && edited)||result.fields?.TITLE||discTitles[result.serial]||result.title||file.name.replace(/\.[^.]+$/,"");

        built=await convert({file,files,result,mode},title,signal,status,meter,current?icon:null,current?background:null);
        const id=built.check.fields.TITLE_ID;
        if(completed.has(id))throw Error("TITLE_ID · "+id);
        const row=document.createElement("div"),link=document.createElement("a"),remove=document.createElement("button");
        link.className="button";
        link.href=URL.createObjectURL(built.output);
        link.download=packageName(title);
        link.textContent=link.download;
        remove.type="button";remove.textContent="×";remove.title=t("discard");
        remove.onclick=()=>release(id);
        row.append(link,remove,document.createElement("br"),built.check.contentId);
        if(built.mountPath)row.append(document.createElement("br"),built.mountPath);
        row.style.overflowWrap="anywhere";row.dir="ltr";
        list.append(row);
        completed.set(id,{row,url:link.href,resources:built.resources});
        link.click();
        success++;
      }catch(error){
        await built?.resources?.dispose();
        if(signal.aborted)break;
        const row=document.createElement("p");
        row.textContent=file.name+" · "+(error.code==="UNSUPPORTED_FORMAT" || error.message==="No supported ISO9660 volume found"?t("unknown"):error.message);
        list.append(row);failed++;
      }
    }
    status.textContent=(signal.aborted?t("cancelled"):"✓ "+success+" · × "+failed);
  }catch(error){status.textContent=error.message;}
  finally{
    controller=undefined;
    el("unified-cancel").hidden=meter.hidden=true;
    el("batch").disabled=el("unified-start").disabled=false;
  }
};
