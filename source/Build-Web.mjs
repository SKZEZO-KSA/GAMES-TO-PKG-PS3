import {createHash} from "node:crypto";
import {readFile,writeFile,readdir} from "node:fs/promises";
import {resolve} from "node:path";

const read=name=>readFile(new URL("./web/"+name,import.meta.url),"utf8");
const files=["languages","build-pkg","retro-self","retro-icon","retro","core","ps2-defaults","ps2-configs","blank-vmc","ps2-build","pop-assets","cdda","pop","local-storage","disc-data","titles","cover-urls","app","unified"];
const code=[];
for(const id of files){
  let module=await read(id+".mjs");
  const exports=[...module.matchAll(/^export (?:async )?(?:function|const) (\w+)/gm)].map(m=>m[1]);
  module=module.replace(/^export /gm,"")
    .replace(/^import (\{[^}]+\}) from "\.\/([^"]+)\.mjs";$/gm,(_,bindings,from)=>"const "+bindings+"=modules["+JSON.stringify(from)+"];");
  code.push("modules["+JSON.stringify(id)+"]=(()=>{\n"+module+"\nreturn {"+exports.join(",")+"};})();");
}
const cores=(await readdir(new URL("./web/vendor/cores/",import.meta.url))).filter(name=>name.endsWith(".SELF")&&!name.startsWith("mednafen_psx_")).map(name=>"vendor/cores/"+name);
if(cores.length!==23)throw Error("Incomplete core bundle");
const assets=Object.fromEntries(await Promise.all(["vendor/SalsaDS.BIN","vendor/atracdenc.js","ps3lzrc.wasm","pkg-crypto.wasm","vendor/RetroXMB-Launcher.BIN","vendor/prboom.wad",...cores]
  .map(async name=>[name,(await readFile(new URL("./web/"+name,import.meta.url))).toString("base64")])));
// Universal NU launcher verified on PS3 with multiple NDS games by SKZEZO.
const approvedNds="897fe5d2ca86f1d5cd271907836c0b2f0b97994a5970060fa8daf601085dbf00";
const ndsHash=createHash("sha256").update(assets["vendor/SalsaDS.BIN"],"base64").digest("hex");
if(ndsHash!==approvedNds || Object.keys(assets).some(k=>/^vendor\/NT[A-Z]{2}\d{5}\.BIN$/.test(k)) ||
   code.some(module=>module.includes("loadDirect") || module.includes("vendor/NTGY82681") || module.includes("vendor/NTXU98852")))
  throw Error("Unexpected NDS launcher. Verify the universal build before updating the approved hash.");
const script='const modules=Object.create(null);\nglobalThis.ps3Assets='+JSON.stringify(assets)+";\n"+code.join("\n");
const html=(await read("index.html")).replace('href="./"','href="#"')
  .replace('<link rel="stylesheet" href="./style.css">',"<style>"+await read("style.css")+"</style>")
  .replace('<script type="module" src="./app.mjs"></script>',()=>"<script type=\"module\">\n"+script.replace(/<\/script/gi,"<\\/script")+"\n</script>")
  .replace('<script type="module" src="./unified.mjs"></script>',"");
const out=resolve(process.argv[2]??"PS3-Disc-Studio.html");
await writeFile(out,html,"utf8");
console.log(out);

