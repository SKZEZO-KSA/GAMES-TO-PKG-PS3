import {previewFiles} from "./cover-urls.mjs";
import {cue} from "./core.mjs";
import {applyPpf} from "./ppf.mjs";
import {patchRom} from "./rom-patch.mjs";

const translations={
  ar:{
    heading:"تحويل عبر Windows",unavailable:"لتفعيل هذا المسار افتح الرابط الذي يظهر عند تشغيل Start-Web.cmd من نسخة Windows.",
    available:"اختر قرصًا أو CUE مع ملفاته. يرسل المتصفح الملفات إلى جهاز Windows المضيف لتشغيل محرك المنصة.",
    files:"قرص ISO أو BIN، أو CUE مع المسارات وSBI",secret:"رمز الاتصال المحلي",icon:"أيقونة PNG أو JPEG",background:"خلفية PNG أو JPEG",
    removeIcon:"حذف الأيقونة",removeBackground:"حذف الخلفية",start:"إنشاء PKG",cancel:"إلغاء",download:"تنزيل PKG",discard:"تحرير مساحة المهمة",
    log:"سجل المحرك",upload:"جارٍ إرسال الملفات إلى محرك Windows",working:"جارٍ التحويل على Windows",done:"الحزمة جاهزة",
    waiting:"جارٍ إلغاء التحويل…",cancelled:"أُلغي التحويل",error:"تعذّر التحويل",noDisc:"اختر CUE مع ملفاته، أو قرص ISO أو BIN.",
    pairing:"افتح الرابط الكامل الذي يعرضه Start-Web.cmd أو أدخل رمز الاتصال.",
    config:"CONFIG مشفّر لـPS2",patch:"باتش PPF / IPS / BPS",allowUnchecked:"السماح بباتش بدون فحص نسخة القرص",
    patchNeedsData:"يلزم وجود ملف بيانات واحد محدد لتطبيق PPF.",patchUnchecked:"هذا الباتش لا يحتوي على بيانات للتحقق من نسخة القرص."
  },
  en:{
    heading:"Convert through Windows",unavailable:"Open the URL printed by Start-Web.cmd from the Windows edition to enable this converter.",
    available:"The selected disc and any track files are sent to the Windows PC hosting this page.",
    files:"ISO, BIN, or CUE with tracks and optional SBI",secret:"Local pairing key",icon:"PNG or JPEG icon",background:"PNG or JPEG background",
    removeIcon:"Remove icon",removeBackground:"Remove background",start:"Build PKG",cancel:"Cancel",download:"Download PKG",discard:"Free job storage",
    log:"Engine log",upload:"Sending files to the Windows engine",working:"Converting on Windows",done:"Package is ready",
    waiting:"Cancelling conversion…",cancelled:"Conversion cancelled",error:"Conversion failed",noDisc:"Choose a CUE with its tracks, an ISO, or a BIN.",
    pairing:"Open the full URL printed by Start-Web.cmd or enter the pairing key.",
    config:"PS2 encrypted CONFIG",patch:"PPF / IPS / BPS patch",allowUnchecked:"Allow a patch without source validation",
    patchNeedsData:"PPF needs one identifiable data file.",patchUnchecked:"This patch does not include a disc validation block."
  }
};
const q=id=>document.getElementById(id), form=q("ps1-form");
const input=name=>form.elements.namedItem(name);
const t=key=>translations[document.documentElement.lang==="ar"?"ar":"en"][key];
const DEFAULT_TITLE_FIELD="display-title";
const matchingKey=s=>/^[a-f0-9]{48}$/.test(s);
const compatible=/\.(iso|img|bin|nes|fds|sfc|smc|gb|gbc|gba|md|gen|sms|gg|a26)$/i;
let hosted=false, selected, job, uploading, timer, preparing;
let state="idle";
function render(){
  for(const node of document.querySelectorAll("[data-ps1]"))node.textContent=t(node.dataset.ps1);
  q("ps1-explanation").textContent=t(hosted?"available":"unavailable");
  q("ps1-start").disabled=state!=="idle";
  q("ps1-cancel").hidden=state!=="upload" && state!=="working";
  q("ps1-discard").hidden=!job || state==="upload" || state==="working";
  q("ps1-download").hidden=state!=="done";
  q("ps1-progress").hidden=state!=="upload" && state!=="working";
}
function say(key,message=""){q("ps1-status").textContent=t(key)+(message?" · "+message:"");}
function secret(){return input("secret").value.trim();}
function remember(){
  if(matchingKey(secret()))try{sessionStorage.setItem("ps3-local-pair",secret());}catch{}
}
function errorText(data,status){return data?.message ?? (status===401?t("pairing"):"HTTP "+status);}
async function request(path,method="GET"){
  const r=await fetch(path,{method,headers:{"X-Studio-Key":secret()},cache:"no-store"});
  if(r.status===204)return;
  const response=await r.json().catch(()=>null);
  if(!r.ok)throw Error(errorText(response,r.status));
  return response;
}
async function refresh(){
  if(!job)return;
  try{
    const result=await request("/api/convert/"+job);
    state=result.state;
    q("ps1-log").textContent=result.log.join("\n");
    q("ps1-debug").hidden=!result.log.length;
    if(state==="done")q("ps1-download").href=result.download;
    if(state==="working"){
      q("ps1-progress").removeAttribute("value");
      timer=setTimeout(refresh,1400);
    }
    say(state,state==="error"?result.log.at(-1):"");
  }catch(error){state="error";say("error",error.message);}
  render();
}
async function remove(){
  clearTimeout(timer);
  if(job){
    await request("/api/convert/"+job,"DELETE");
    job=undefined;
  }
  state="idle";
  q("ps1-log").textContent="";
  q("ps1-debug").hidden=true;
  render();
}
function upload(body){
  return new Promise((resolve,reject)=>{
    const xhr=new XMLHttpRequest();
    uploading=xhr;
    xhr.open("POST","/api/convert");
    xhr.setRequestHeader("X-Studio-Key",secret());
    xhr.responseType="json";
    xhr.upload.onprogress=event=>{
      if(event.lengthComputable){
        q("ps1-progress").max=event.total;
        q("ps1-progress").value=event.loaded;
        say("upload",Math.round(100*event.loaded/event.total)+"%");
      }
    };
    xhr.onload=()=>xhr.status===202?resolve(xhr.response):reject(Error(errorText(xhr.response,xhr.status)));
    xhr.onerror=()=>reject(Error("Connection lost"));
    xhr.onabort=()=>reject(new DOMException("Cancelled","AbortError"));
    xhr.onloadend=()=>{uploading=undefined;};
    xhr.send(body);
  });
}
form.onsubmit=async event=>{
  event.preventDefault();
  if(state!=="idle")return;
  if(!matchingKey(secret())){say("error",t("pairing"));return;}
  const manual=Array.from(input("discs").files);
  const files=manual.length?manual:selected?.files??[];
  const disk=manual.length?(manual.find(f=>/\.cue$/i.test(f.name))??manual.find(f=>compatible.test(f.name))):selected?.file;
  if(!disk){say("error",t("noDisc"));return;}
  try{
    state="upload";
    preparing=new AbortController();
    render();
    remember();
    const body=new FormData();
    const patch=input("patch").files[0];
    let descriptor=disk;
    if(/\.cue$/i.test(disk.name)){
      const groups=await cue(disk,files);
      const data=Array.from(new Set(groups.filter(g=>g.lines.some(line=>/^\s*TRACK\s+\d+\s+MODE[12]\//i.test(line))).map(g=>g.file)));
      if(patch && data.length!==1)throw Error(t("patchNeedsData"));
      for(const track of new Set(groups.map(group=>group.file)))
        body.append("track",patch && track===data[0]?await patched(track,patch):track,track.name);
      const sbi=files.find(f=>f.name.toLowerCase()===disk.name.replace(/\.cue$/i,".sbi").toLowerCase());
      if(sbi)body.append("sbi",sbi,sbi.name);
      const overrideName=disk.name.replace(/\.cue$/i,".ps3config");
      const override=files.find(f=>f.name.toLowerCase()===overrideName.toLowerCase());
      if(override)body.append("ps3config",override,overrideName);
    }else if(patch)descriptor=/\.(ips|bps)$/i.test(patch.name)?await patchRom(disk,patch):await patched(disk,patch);
    body.append("disc",descriptor,disk.name);
    const title=input("title").value.trim();
    if(title)body.append("title",title);
    const auto=manual.length?{}:await previewFiles(disk,selected?.result);
    for(const slot of ["icon","background","config"]){
      const art=input(slot).files[0]??auto[slot];
      if(art)body.append(slot,art,art.name);
    }
    for(const flag of ["removeIcon","removeBackground"])if(input(flag).checked)body.append(flag,"1");
    preparing.signal.throwIfAborted();
    say("upload");
    const response=await upload(body);
    job=response.id;
    await refresh();
  }catch(error){
    state=job?"error":"idle";
    say(error.name==="AbortError"?"cancelled":"error",error.name==="AbortError"?"":error.message);
    render();
  } finally {preparing=undefined;}
};
async function patched(image,patch){
  const result=await applyPpf(image,patch,preparing.signal);
  if(!result.verified && !input("allowUnchecked").checked)throw Error(t("patchUnchecked"));
  return result.image;
}
q("ps1-cancel").onclick=async ()=>{
  if(uploading){uploading.abort();return;}
  if(state==="upload" && preparing){preparing.abort();return;}
  try{say("waiting");await remove();say("cancelled");}catch(error){say("error",error.message);}
};
q("ps1-discard").onclick=async ()=>{
  try{await remove();q("ps1-status").textContent="";}catch(error){say("error",error.message);}
};
window.addEventListener("ps3-language",render);
window.addEventListener("ps3-selection",({detail})=>{
  selected=["PS1","PS2"].includes(detail.result.platform)||detail.result.core?detail:undefined;
  if(selected && !input("discs").files.length){
    input("title").value=q(DEFAULT_TITLE_FIELD).value;
    if(hosted && detail.result.platform==="PS1")q("ps1-builder").open=true;
  }
});
input("discs").onchange=()=>{
  const files=Array.from(input("discs").files);
  const main=files.find(f=>/\.cue$/i.test(f.name))??files.find(f=>compatible.test(f.name));
  if(main)input("title").value=main.name.replace(/\.[^.]+$/,"").slice(0,128);
};
window.addEventListener("ps3-title",({detail})=>{
  if(selected&&!input("discs").files.length)input("title").value=detail;
});
render();
if(location.protocol==="http:" || location.protocol==="https:"){
  void fetch("/api/local",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(async api=>{
    if(!api?.ps1)return;
    hosted=true;
    form.hidden=false;
    const fragment=location.hash.slice(1);
    if(matchingKey(fragment)){
      input("secret").value=fragment;
      remember();
      history.replaceState(null,"",location.pathname+location.search);
    }else try{input("secret").value=sessionStorage.getItem("ps3-local-pair")??"";}catch{}
    render();
    if(matchingKey(secret())){
      const current=await request("/api/convert/current");
      if(current.id){job=current.id;await refresh();}
    }
  }).catch(error=>{if(hosted)say("error",error.message);});
}

