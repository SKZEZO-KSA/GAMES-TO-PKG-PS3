import {previewFiles} from "./cover-urls.mjs";
import {retroInfo,buildRetroPkg} from "./retro.mjs";
import {patchRom} from "./rom-patch.mjs";
import {loadPkgCrypto} from "./build-pkg.mjs";
import {pkg} from "./core.mjs";

const strings={
  ar:{heading:"ألعاب الريترو · PKG",rom:"ملف اللعبة",launcher:"مشغّل RetroXMB",patch:"باتش IPS/BPS",advanced:"إعداد النواة",core:"مسار نواة RetroArch",start:"إنشاء PKG",download:"تنزيل PKG",missing:"اختر ملف اللعبة.",secure:"يلزم HTTPS أو localhost.",unsupported:"لا توجد نواة PS3 معتمدة لهذا الملف.",busy:"جارٍ التغليف…",done:"الحزمة جاهزة"},
  en:{heading:"Retro games · PKG",rom:"Game ROM",launcher:"RetroXMB launcher",patch:"IPS/BPS patch",advanced:"Core settings",core:"RetroArch core path",start:"Build PKG",download:"Download PKG",missing:"Choose a game ROM.",secure:"Use HTTPS or localhost.",unsupported:"No supported PS3 core profile for this file.",busy:"Building package…",done:"Package ready"}
};
const get=id=>document.getElementById(id), form=get("retro-form");
const f=name=>form.elements.namedItem(name), file=name=>f(name).files[0];
const t=key=>strings[document.documentElement.lang==="ar"?"ar":"en"][key];
let selected, download;
function render(){for(const node of document.querySelectorAll("[data-retro]"))node.textContent=t(node.dataset.retro);}
window.addEventListener("ps3-language",render);
window.addEventListener("ps3-selection",({detail})=>{
  selected=detail.result.core?detail.file:undefined;
  if(selected&&!file("rom")){
    get("retro-builder").open=true;
    f("title").value=get("display-title").value;
  }
});
window.addEventListener("ps3-title",({detail})=>{
  if(selected&&!file("rom"))f("title").value=detail;
});
f("rom").onchange=async ()=>{
  const rom=file("rom");
  if(rom)f("title").value=(await retroInfo(rom))?.title??"";
};
form.onsubmit=async event=>{
  event.preventDefault();
  const status=get("retro-status"), button=form.querySelector("button[type=submit]"), link=get("retro-download");
  const original=file("rom")??selected;
  if(!globalThis.crypto?.subtle){status.textContent=t("secure");return;}
  if(!original){status.textContent=t("missing");return;}
  if(!(await retroInfo(original))?.core){status.textContent=t("unsupported");return;}
  if(download)URL.revokeObjectURL(download);
  link.hidden=true;button.disabled=true;status.textContent=t("busy");
  try{
    const response=globalThis.ps3Wasm?Uint8Array.from(atob(globalThis.ps3Wasm),c=>c.charCodeAt(0)):
      await fetch(new URL("./pkg-crypto.wasm",import.meta.url)).then(r=>{
        if(!r.ok)throw Error("WebAssembly HTTP "+r.status);
        return r.arrayBuffer();
      });
    const rom=file("patch")?await patchRom(original,file("patch")):original;
    const launcher=file("launcher")??await fetch(new URL("./vendor/RetroXMB-Launcher.BIN",location.href)).then(response=>{
      if(!response.ok)throw Error(t("launcher"));
      return response.blob();
    }).catch(()=>{throw Error(t("launcher"));});
    const auto=await previewFiles(original,await retroInfo(original));
    const result=await buildRetroPkg({rom,launcher,title:f("title").value,icon:file("icon")??auto.icon,
      background:file("background")??auto.background},await loadPkgCrypto(response));
    const readback=await pkg(result.pkg);
    if(readback.fields.TITLE_ID!==result.id)throw Error("PKG readback failed");
    download=URL.createObjectURL(result.pkg);
    link.href=download;link.download=result.title.replace(/[<>:"/\\|?*\x00-\x1f]/g,"_")+".pkg";link.hidden=false;
    status.textContent=t("done")+" · "+result.id;
  }catch(error){status.textContent=error.message;}
  finally{button.disabled=false;}
};
render();

