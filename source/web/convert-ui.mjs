import {previewFiles} from "./cover-urls.mjs";
import {storage} from "./local-storage.mjs";
import {loadPkgCrypto} from "./build-pkg.mjs";
import {gameConfig,preparePs2,makePs2Pkg} from "./ps2-build.mjs";
import {disc,pkg} from "./core.mjs";

const labels={
  ar:{
    heading:"إنشاء حزمة PS2 في المتصفح",description:"اختر قرص PS2 وقالب PS2 Classics Placeholder R3 وملف ps2.key من مجلد أدواتك. يجري التحويل محليًا على جهازك.",
    advanced:"قالب ومفتاح بديلان",image:"قرص PS2 ‏ISO أو BIN",template:"قالب PS2U10000 بصيغة PKG",key:"ملف ps2.key",title:"اسم اللعبة في PS3 (اختياري)",
    config:"CONFIG مشفّر (اختياري)",lookup:"ابحث عن CONFIG مطابق في قاعدة webMAN",icon:"أيقونة PNG (اختياري)",background:"خلفية PNG (اختياري)",
    removeIcon:"حذف الأيقونة",removeBackground:"حذف الخلفية",start:"إنشاء PKG",cancel:"إلغاء",download:"تنزيل PKG",discard:"تحرير المساحة",
    selected:"القرص المحدد في القارئ",preparing:"جارٍ فحص القرص والقالب…",identify:"تحديد معرّف التثبيت",enc:"تشفير قرص PS2",hash:"حساب بصمة الحزمة",pkg:"كتابة PKG",
    configFound:"أُدرج CONFIG مطابق",configMissing:"لم يوجد CONFIG مطابق",configOffline:"تعذّر الاتصال بقاعدة CONFIG",verified:"اكتمل إنشاء الحزمة ونجحت إعادة قراءة بياناتها",
    aborted:"أُلغي التحويل",error:"تعذّر إنشاء الحزمة",secure:"افتح الصفحة عبر HTTPS أو localhost لاستخدام التشفير المحلي.",
    choose:"اختر قرص PS2 أولًا.",large:"هذا القرص يحتاج متصفحًا يدعم التخزين المحلي للملفات الكبيرة عبر OPFS.",
    invalidCue:"مسار PS2 يدعم CUE يحتوي على BIN واحد يبدأ عند 00:00:00."
  },
  en:{
    heading:"Build a PS2 package in your browser",description:"Choose a PS2 disc, the PS2 Classics Placeholder R3 package, and ps2.key from your tools. Conversion runs on this device.",
    advanced:"Custom template and key",image:"PS2 ISO or BIN",template:"PS2U10000 placeholder PKG",key:"ps2.key file",title:"PS3 display title (optional)",
    config:"Encrypted CONFIG (optional)",lookup:"Look up matching CONFIG in webMAN",icon:"PNG icon (optional)",background:"PNG background (optional)",
    removeIcon:"Remove icon",removeBackground:"Remove background",start:"Build PKG",cancel:"Cancel",download:"Download PKG",discard:"Free storage",
    selected:"Disc selected in the reader",preparing:"Checking disc and template…",identify:"Calculating install ID",enc:"Encrypting PS2 image",hash:"Hashing package",pkg:"Writing PKG",
    configFound:"Matching CONFIG included",configMissing:"No matching CONFIG found",configOffline:"CONFIG database unavailable",verified:"Package built and read back successfully",
    aborted:"Conversion cancelled",error:"Could not create package",secure:"Use HTTPS or localhost for local encryption.",
    choose:"Choose a PS2 disc first.",large:"This disc needs a browser with OPFS file storage for large files.",
    invalidCue:"PS2 CUE must contain one BIN track starting at 00:00:00."
  }
};
const el=id=>document.getElementById(id), form=el("build-form");
const msg=key=>labels[document.documentElement.lang==="ar"?"ar":"en"][key];
const file=name=>form.elements.namedItem(name).files[0];
const checked=name=>form.elements.namedItem(name).checked;
let picked, current, artifact, url;
function translate(){
  for(const node of document.querySelectorAll("[data-build]")) node.textContent=msg(node.dataset.build);
  el("build-selected").textContent=picked?msg("selected")+" · "+picked.file.name:"";
}
window.addEventListener("ps3-language",translate);
window.addEventListener("ps3-selection",({detail})=>{
  picked=detail.result.platform==="PS2"?detail:undefined;translate();
  if(picked&&!file("disc")){
    el("builder").open=true;
    form.elements.namedItem("title").value=el("display-title").value;
  }
});
window.addEventListener("ps3-title",({detail})=>{
  if(picked&&!file("disc"))form.elements.namedItem("title").value=detail;
});
translate();

function pickedImage(){
  if(!picked)return;
  if(!picked.result.groups)return picked.file;
  const [first,...other]=picked.result.groups;
  const tracks=first?.lines.filter(line=>/^\s*TRACK\b/i.test(line));
  if(other.length || tracks?.length!==1 || !/MODE[12]\/(2048|2352)\b/i.test(tracks[0]) ||
     !first.lines.some(line=>/^\s*INDEX\s+01\s+00:00:00\s*$/i.test(line)))
    throw Error(msg("invalidCue"));
  return first.file;
}
function status(key,detail=""){el("build-status").textContent=msg(key)+(detail?" · "+detail:"");}
function busy(active){
  for(const input of form.querySelectorAll("input,button[type=submit]"))input.disabled=active;
  el("build-cancel").hidden=!active;
  el("build-progress").hidden=!active;
}
async function findConfig(id,signal){
  if(!/^[A-Z]{4}-\d{5}$/.test(id??""))return;
  const stem=id.replace(/^([A-Z]{4})-(\d{3})(\d{2})$/,"$1_$2.$3");
  const u="https://raw.githubusercontent.com/aldostools/webMAN-MOD/master/_Projects_/updater/PS2CONFIG/USRDIR/CONFIG/ENC/"+stem+".ENC";
  const response=await fetch(u,{signal});
  if(response.status===404)return;
  if(!response.ok)throw Error("HTTP "+response.status);
  return response.blob();
}
async function discard(){
  if(url){URL.revokeObjectURL(url);url=undefined;}
  el("build-download").hidden=true;
  el("build-discard").hidden=true;
  const old=artifact;artifact=undefined;
  await old?.dispose();
}
el("build-cancel").onclick=()=>current?.abort();
el("build-discard").onclick=()=>{void discard();el("build-status").textContent="";};
form.onsubmit=async event=>{
  event.preventDefault();
  if(current)return;
  if(!globalThis.crypto?.subtle){status("error",msg("secure"));return;}
  current=new AbortController();
  const signal=current.signal;
  try{
    const image=file("disc")??pickedImage();
    if(!image){status("error",msg("choose"));return;}
    const options={image,template:file("template"),license:file("license"),config:file("config"),icon:file("icon"),background:file("background"),
      title:form.elements.namedItem("title").value,removeIcon:checked("removeIcon"),removeBackground:checked("removeBackground")};
    const lookup=checked("lookup");
    busy(true);
    el("build-progress").value=0;
    await discard();
    status("preparing");
    let note="";
    if(lookup && !options.config){
      const info=await disc(image);
      try{options.config=await gameConfig(info.serial,signal);note=options.config?"configFound":"configMissing";}
      catch(error){if(signal.aborted)throw error;note="configOffline";}
    }
    const auto=file("disc")?await previewFiles(image,await disc(image)):await previewFiles(picked?.file,picked?.result);
    options.icon??=auto.icon;
    options.background??=auto.background;
    const prepared=await preparePs2(options);
    signal.throwIfAborted();
    const embedded=globalThis.ps3Wasm;
    const wasm=embedded?Uint8Array.from(atob(embedded),x=>x.charCodeAt(0)):
      await fetch(new URL("./pkg-crypto.wasm",import.meta.url),{signal}).then(r=>{
        if(!r.ok)throw Error("WebAssembly HTTP "+r.status);
        return r.arrayBuffer();
      });
    const crypt=await loadPkgCrypto(wasm);
    artifact=await storage(image.size);
    const result=await makePs2Pkg(options,prepared,crypt,artifact.stage,artifact.output,{signal,progress(phase,fraction){
      el("build-progress").value=phase==="enc"?fraction*0.35:phase==="hash"?0.35+fraction*0.15:0.50+fraction*0.50;
      status(phase,Math.round(fraction*100)+"%"+(note?" · "+msg(note):""));
    }});
    await artifact.stage.dispose();
    signal.throwIfAborted();
    const parsed=await pkg(result);
    signal.throwIfAborted();
    if(parsed.serial!==prepared.input.serial || !parsed.entries.some(e=>e.name==="USRDIR/ISO.BIN.ENC"))
      throw Error("Package readback failed");
    url=URL.createObjectURL(result);
    const download=el("build-download");
    download.href=url;
    download.download=prepared.title.replace(/[<>:"/\\|?*\x00-\x1f]/g,"_").slice(0,100)+".pkg";
    download.hidden=false;el("build-discard").hidden=false;
    status("verified",note?msg(note):"");
  } catch(error){
    await discard();
    status(signal.aborted?"aborted":"error",signal.aborted?"":error.message);
  } finally {
    busy(false);current=undefined;
  }
};

