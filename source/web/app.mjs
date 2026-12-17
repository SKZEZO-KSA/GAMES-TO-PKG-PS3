import {languages,message} from "./languages.mjs";
import {getArtwork,artChoices,artworkUrl} from "./cover-urls.mjs";
import {discTitles} from "./titles.mjs";
import {inspect,mergeCue,cueTracks,matchTrack} from "./core.mjs";
const strings={
  ar:{editTitle:"اسم اللعبة في قائمة PS3",unknownVersion:"غير مسجّلة في الملف",heading:"GAMES TO PKG PS3",intro:"افحص أقراصك وحزمك من المتصفح. تبقى الملفات على جهازك.",drop:"أسقط ملفات الألعاب هنا",choose:"اختر الملفات",contents:"محتويات الحزمة",convert:"التحويل على Windows",desktop:"استخدم نسخة Windows لإنشاء PKG بمحركات جهازك. يتاح تحويل PS2 محليًا في المتصفح، وتستخدم نسخة Windows محركات PS1 والأدوات المحلية الأخرى.",config:"يدعم التحويل اختيار CONFIG بحسب معرّف قرص PS2. نتيجة التوافق تعتمد على إصدار اللعبة والمحاكي.",db:"قاعدة CONFIG من Aldostools",busy:"جارٍ الفحص…",platform:"المنصة",serial:"معرّف القرص",version:"نسخة القرص",volume:"اسم وحدة التخزين",content:"معرّف المحتوى",tracks:"ملفات المسارات",merge:"جهّز BIN و CUE مدمجين",download:"تنزيل",filter:"ابحث باسم الملف",entries:"ملف",unsupported:"تعذّر الفحص"},
  en:{editTitle:"Game title on the PS3",unknownVersion:"Not recorded in this file",heading:"GAMES TO PKG PS3",intro:"Inspect discs and packages in your browser. Your files stay on your device.",drop:"Drop game files here",choose:"Choose files",contents:"Package contents",convert:"Windows conversion",desktop:"Use the Windows edition to build PKGs with your local engines. The browser builds PS2 Classics packages locally. Windows provides the PS1 engine and other local tools.",config:"The converter can select a CONFIG by PS2 disc ID. Compatibility depends on the game revision and emulator.",db:"Aldostools CONFIG database",busy:"Inspecting…",platform:"Platform",serial:"Disc ID",version:"Disc version",volume:"Volume name",content:"Content ID",tracks:"Track files",merge:"Prepare merged BIN and CUE",download:"Download",filter:"Filter by filename",entries:"entries",unsupported:"Could not inspect"}
};
const $=id=>document.getElementById(id);
let preference;
try { preference=localStorage.getItem("ps3-studio-language"); } catch {}
let language=Object.hasOwn(languages,preference)?preference:"en", files=[], current, info, ticket=0, urls=[], artwork={};
const t=key=>message(language,key)??strings[language]?.[key]??strings.en[key];
const url=blob=>{const value=URL.createObjectURL(blob);urls.push(value);return value;};
function control(parent, text, fn) {
  const button=document.createElement("button");
  button.textContent=text; button.onclick=fn; parent.append(button); return button;
}
function queue() {
  $("queue").replaceChildren();
  for(const file of files) {
    const button=control($("queue"),file.name,()=>select(file));
    button.dir="auto";button.setAttribute("aria-pressed",String(current===file));
  }
}
function render() {
  for(const [key,slot] of [["icon","ICON0"],["background","PIC1"]]){
    const label=$(key+"-filename");
    if(label)label.textContent=artwork[slot]?.name||t("emptyArt");
  }
  for(const u of urls) URL.revokeObjectURL(u);
  urls=[];
  $("result").hidden=!info;
  if(!info) return;
  $("title").textContent=$("display-title").value || info.fields?.TITLE || info.title || current.name.replace(/\.[^.]+$/,"");
  if($("wave")){
    $("display-title").readOnly=info.platform==="PS3 PKG";
    $("preview-time").textContent=new Date().toLocaleString(language,{day:"numeric",month:"numeric",hour:"2-digit",minute:"2-digit"});
  }else $("title-editor").hidden=info.platform==="PS3 PKG";
  for(const id of ["facts","art","actions"]) $(id).replaceChildren();
  const fields={platform:info.platform,serial:info.serial??info.fields?.DISC_ID??info.fields?.TITLE_ID,
    version:(info.version??info.fields?.DISC_VERSION??(info.hasDiscMetadata?undefined:info.fields?.APP_VER??info.fields?.VERSION))??t("unknownVersion"),
    content:info.contentId,tracks:info.groups?.length};
  for(const [key,value] of Object.entries(fields)) if(value!==undefined && value!=="") {
    const dt=document.createElement("dt"), dd=document.createElement("dd");
    dt.textContent=t(key)||key; dd.textContent=value; dd.dir="auto"; $("facts").append(dt,dd);
  }
  for(const [name,bytes] of [["ICON0",info.image],["PIC1",info.background]]) {
    const card=document.createElement("figure"), caption=document.createElement("figcaption");
    card.className="art-card";caption.textContent=name;
    const source=name in artwork?artwork[name]:bytes?new Blob([bytes],{type:"image/png"}):name==="ICON0"?info.cover:info.scene;
    const preview=$(name==="ICON0"?"preview-icon":"preview-scene");
    if(!preview){card.append(caption);$("art").append(card);continue;}
    preview.style.backgroundImage="";
    if(source){
      const image=new Image();image.alt=name;card.append(image);
      const show=src=>{
        if(!image.isConnected)return;
        image.src=src;
        preview.style.backgroundImage='url("'+src+'")';
      };
      const fallback=()=>{
        image.onerror=null;
        artworkUrl(source).then(show).catch(()=>{});
      };
      image.onerror=fallback;
      const src=url(source);
      image.src=src;
      preview.style.backgroundImage='url("'+src+'")';
    }else{
      const empty=document.createElement("span");empty.textContent="—";empty.className="art-placeholder";card.append(empty);
    }
    card.append(caption);
    if(info.platform!=="PS3 PKG" && $("unified-form")){
      const controls=document.createElement("div");
      controls.className="art-controls";
      const remove=control(controls,t("remove"),()=>{
        artwork[name]=null;
        render();
      });
      remove.disabled=artwork[name]===null;
      const restore=control(controls,t("restore"),()=>{
        delete artwork[name];
        $("unified-form").elements.namedItem(name==="ICON0"?"icon":"background").value="";
        render();
      });
      restore.disabled=!(name in artwork);
      card.append(controls);
    }
    $("art").append(card);
  }
  if(!$("unified-form") && info.groups?.length>1) control($("actions"),t("merge"),()=>{
    try {
      const name=current.name.replace(/\.cue$/i,"")+"-merged", merged=mergeCue(info.groups,name+".bin");
      $("actions").replaceChildren();
      for(const ext of ["bin","cue"]) {
        const link=document.createElement("a");
        link.href=url(merged[ext]);link.download=name+"."+ext;
        link.textContent=t("download")+" "+ext.toUpperCase();$("actions").append(link);
      }
    } catch(error){$("status").textContent=error.message;}
  });
  $("contents").hidden=!info.entries;
  list();
}
function list(){
  $("entries").replaceChildren();
  if(!info?.entries) return;
  const filter=$("search").value.toLowerCase();
  const matches=info.entries.filter(e=>e.name.toLowerCase().includes(filter));
  for(const entry of matches.slice(0,500)){
    const row=document.createElement("div"), name=document.createElement("span"),size=document.createElement("span");
    row.className="entry";name.textContent=entry.name;size.textContent=entry.size.toLocaleString()+" B";
    row.append(name,size);$("entries").append(row);
  }
  const total=document.createElement("p");total.textContent=Math.min(matches.length,500)+" / "+matches.length+" "+t("entries");$("entries").append(total);
}
async function cover(result,id){
  const [icon,scene]=await getArtwork(current,result,early=>{
    if(early&&id===ticket&&info===result&&result.cover!==early){
      result.cover=early;render();
    }
  });
  if(id!==ticket)return;
  const changed=result.cover!==icon||result.scene!==scene;
  result.cover=icon;
  result.scene=scene;
  if(changed&&(icon||scene))render();
}
const handles=new WeakMap();
const readFailure=error=>["NotReadableError","NotAllowedError","NotFoundError","SecurityError"].includes(error.name);
async function refreshFile(file){
  const handle=await handles.get(file);
  if(handle?.kind!=="file")return file;
  const fresh=await handle.getFile();
  if(fresh.name!==file.name || fresh.size!==file.size || fresh.lastModified!==file.lastModified)
    throw new DOMException("File changed","NotReadableError");
  handles.set(fresh,Promise.resolve(handle));
  return fresh;
}
let pendingTracks=false;
async function openGameFolder(entries,id){
  if(id!==ticket)return;
  if(pendingTracks)return addTracks(id,entries);
  const usable=entries.filter(item=>/\.(cue|bin|iso|img|sbi|ps3config|nes|fds|sfc|smc|gb|gbc|gba|md|gen|sms|gg|a26|ngp|ngc|pce|ws|wsc|vb|zip|wad|pak)$/i.test(item.name));
  if(!usable.length){$("status").textContent=t("unknown");return;}
  const picked=[];
  for(const item of usable){
    if(id!==ticket)return;
    const file=item.kind==="file"?await item.getFile():item;
    if(item.kind==="file")handles.set(file,Promise.resolve(item));
    picked.push(file);
  }
  if(id===ticket)load(picked);
}
async function openFolderHandle(dir,id){
  const entries=await directoryFiles(dir);
  if(id!==ticket)return;
  trackDirectory=dir;
  await openGameFolder(entries,id);
}
function folderError(error){
  if(error.name!=="AbortError")$("status").textContent=t("unreadable");
}
async function openDroppedFolder(entry,id){
  const reader=entry.createReader(),entries=[];
  for(;;){
    const chunk=await new Promise((resolve,reject)=>reader.readEntries(resolve,reject));
    if(!chunk.length)break;
    for(const child of chunk){
      if(child.isFile)entries.push({kind:"file",name:child.name,getFile:()=>new Promise((resolve,reject)=>child.file(resolve,reject))});
    }
  }
  await openGameFolder(entries,id);
}

let trackDirectory;
const askedForTracks=new WeakSet();
async function requestCueDirectory(id,file){
  if(askedForTracks.has(file)||!globalThis.showDirectoryPicker)return false;
  askedForTracks.add(file);
  try{
    const startIn=await handles.get(file);
    const dir=await globalThis.showDirectoryPicker({id:"cue-tracks",mode:"read",...(startIn?{startIn}:{})});
    if(id!==ticket)return true;
    trackDirectory=dir;
    return await searchPreviousFolder(id,file);
  }catch{return false;}
}
async function directoryFiles(dir){
  const candidates=[];
  for await(const entry of dir.values()){
    if(entry.kind==="file")candidates.push(entry);
  }
  return candidates;
}
async function searchPreviousFolder(id,file){
  if(!trackDirectory)return false;
  try{
    const descriptor=await trackDirectory.getFileHandle(file.name);
    const local=await descriptor.getFile();
    if(local.size!==file.size || local.lastModified!==file.lastModified ||
       await local.text()!==await file.text())return false;
    const candidates=await directoryFiles(trackDirectory);
    const available=(await cueTracks(file)).some(({name})=>!matchTrack(name,files)&&matchTrack(name,candidates));
    if(!available)return false;
    await addTracks(id,candidates);
    return true;
  }catch{return false;}
}
async function addTracks(id,provided){
  if(id!==ticket)return;
  const additions=new Set();
  try{
    const needed=new Set();
    for(const descriptor of files.filter(f=>/\.cue$/i.test(f.name))){
      for(const {name} of await cueTracks(descriptor)){
        if(!matchTrack(name,files))needed.add(name);
      }
    }
    for(const name of needed){
      const item=matchTrack(name,provided);
      if(!item)continue;
      if(item.kind==="file"){
        const file=await item.getFile();
        handles.set(file,Promise.resolve(item));
        additions.add(file);
      }else additions.add(item);
    }
    if(id!==ticket)return;
    files=[...files,...additions];
    await select(current);
  }catch(error){
    if(id===ticket)showMissing(id,error.message);
  }
}
function showMissing(id,detail){
  pendingTracks=true;
  const status=$("status");
  status.textContent=t("missingBin")+" · "+detail+" ";
  control(status,t("addBin"),()=>{
    const picker=document.createElement("input");
    picker.type="file";
    picker.multiple=true;
    picker.onchange=()=>addTracks(id,[...picker.files]);
    picker.click();
  });
}

async function select(file) {
  pendingTracks=false;
  const id=++ticket; current=file; info=undefined; artwork=artChoices(file); $("display-title").value=""; queue();render();$("search").value="";
  window.dispatchEvent(new CustomEvent("ps3-selection",{detail:{file,result:{}}}));
  delete $("status").dataset.unknown;
  $("status").textContent=t("busy");
  try {
    let result;
    try{
      result=await inspect(file,files);
    }catch(error){
      if(!readFailure(error) || id!==ticket)throw error;
      const index=files.indexOf(file);
      const fresh=await Promise.all(files.map(refreshFile));
      if(id!==ticket)return;
      files=fresh;
      current=file=files[index];
      artwork=artChoices(file);
      queue();
      result=await inspect(file,files);
    }
    if(id!==ticket)return;
    if(["ISO9660","CUE"].includes(result.platform)){
      $("status").dataset.unknown="1";
      $("status").textContent=t("unknown");
      return;
    }
    if(["PS1","PS2"].includes(result.platform) && discTitles[result.serial])result.title=discTitles[result.serial];
    info=result;render();void cover(result,id);$("status").textContent="";
    $("display-title").value=$("title").textContent.slice(0,128);
    window.dispatchEvent(new CustomEvent("ps3-selection",{detail:{file,result,files}}));
  }catch(error){
    if(id!==ticket)return;
    const status=$("status");
    if(error.code==="CUE_TRACKS"){
      if(await searchPreviousFolder(id,file) || id!==ticket)return;
      if(await requestCueDirectory(id,file) || id!==ticket)return;
      showMissing(id,error.missing.join(" · "));
      return;
    }
    if(error.code==="UNSUPPORTED_FORMAT" || error.message==="No supported ISO9660 volume found"){
      status.dataset.unknown="1";status.textContent=t("unknown");return;
    }
    if(!readFailure(error)){
      status.textContent=t("unsupported")+" · "+error.message;
      return;
    }
    status.textContent=t("unreadable")+" ";
    control(status,t("retry"),()=>$("files").click());
  }
}
function load(list) {
  if(!list.length)return;
  if(pendingTracks && [...list].every(f=>/\.(bin|img)$/i.test(f.name))){
    return addTracks(ticket,[...list]);
  }
  files=[...list];
  select(files.find(f=>/\.cue$/i.test(f.name))||files[0]);
}
function translate(){
  document.documentElement.lang=language;
  document.documentElement.dir=language==="ar"?"rtl":"ltr";
  $("language").value=language;
  if($("status").dataset?.unknown) $("status").textContent=t("unknown");
  for(const el of document.querySelectorAll("[data-k]")) el.textContent=t(el.dataset.k);
  $("search").placeholder=t("filter");$("search").setAttribute("aria-label",t("filter"));
  render();
  window.dispatchEvent(new Event("ps3-language"));
}
$("language").onchange=()=>{
  language=$("language").value;
  try { localStorage.setItem("ps3-studio-language",language); } catch {}
  translate();
};
$("files").onclick=e=>{e.target.value="";};
$("files").onchange=e=>load(e.target.files);
$("search").oninput=list;
$("display-title").oninput=()=>{
  const title=$("display-title").value.trim();
  $("title").textContent=title||info?.fields?.TITLE||info?.title||current.name.replace(/\.[^.]+$/,"");
  window.dispatchEvent(new CustomEvent("ps3-title",{detail:title}));
};
document.addEventListener("change",({target})=>{
  if(!info || !(target instanceof HTMLInputElement))return;
  const slot={icon:"ICON0",background:"PIC1",removeIcon:"ICON0",removeBackground:"PIC1"}[target.name];
  if(!slot)return;
  if(target.type==="checkbox"){
    if(target.checked)artwork[slot]=null;
    else{
      const file=target.form.elements.namedItem(slot==="ICON0"?"icon":"background").files[0];
      if(file)artwork[slot]=file;else delete artwork[slot];
    }
  }else{
    const remove=target.form.elements.namedItem(slot==="ICON0"?"removeIcon":"removeBackground");
    if(remove?.checked)artwork[slot]=null;
    else if(target.files[0])artwork[slot]=target.files[0];
    else delete artwork[slot];
  }
  render();
});
function stopDrag(){
  document.documentElement.classList.remove("drag-active");
}
window.addEventListener("dragover",e=>{
  if(!Array.from(e.dataTransfer.types).includes("Files"))return;
  e.preventDefault();
  e.dataTransfer.dropEffect="copy";
  document.documentElement.classList.add("drag-active");
},true);
window.addEventListener("dragleave",e=>{if(!e.relatedTarget)stopDrag();},true);
window.addEventListener("dragend",stopDrag,true);
window.addEventListener("blur",stopDrag);
$("drop").onclick=e=>{
  if(!e.target.closest("label,input,button,a"))$("files").click();
};
window.addEventListener("drop",e=>{
  stopDrag();
  const item=e.dataTransfer.items?.length===1?e.dataTransfer.items[0]:null;
  const entry=item?.webkitGetAsEntry?.();
  if(entry?.isDirectory){
    e.preventDefault();
    const id=ticket;
    if(item.getAsFileSystemHandle){
      item.getAsFileSystemHandle().then(handle=>handle?.kind==="directory"?openFolderHandle(handle,id):openDroppedFolder(entry,id)).catch(folderError);
    }else openDroppedFolder(entry,id).catch(folderError);
    return;
  }
  const dropped=[...e.dataTransfer.files];
  if(!dropped.length)return;
  e.preventDefault();
  const art=e.target.closest?.("label")?.querySelector('input[name="icon"],input[name="background"]');
  if(art && dropped.length===1 && /^image\/(png|jpeg|webp)$/.test(dropped[0].type)){
    art.files=e.dataTransfer.files;
    art.dispatchEvent(new Event("change",{bubbles:true}));
    return;
  }
  const items=Array.from(e.dataTransfer.items??[]).filter(item=>item.kind==="file");
  if(items.length===dropped.length){
    items.forEach((item,i)=>{
      if(!item.getAsFileSystemHandle)return;
      try{handles.set(dropped[i],item.getAsFileSystemHandle().catch(()=>null));}catch{}
    });
  }
  load(dropped);
},true);
translate();

function drawPreview(){
  const canvas=$("wave");
  if(!canvas?.getContext)return;
  const g=canvas.getContext("2d");
  for(let i=0;i<90;i++){
    const f=i/89;
    g.beginPath();
    g.moveTo(-20,322+f*73);
    g.bezierCurveTo(320,400-f*155,560,320+f*110,870,388+f*72);
    g.bezierCurveTo(1060,425+f*125,1160,405+f*32,1310,382-f*6);
    g.strokeStyle="rgba(161,208,255,"+(.018+.32*Math.pow(Math.abs(f*2-1),12))+")";
    g.lineWidth=3;
    g.stroke();
  }
}
drawPreview();
