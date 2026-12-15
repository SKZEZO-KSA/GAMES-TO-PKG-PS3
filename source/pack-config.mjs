import {ps2Defaults} from "./web/ps2-defaults.mjs";
import fs from "node:fs";
import crypto from "node:crypto";
import zlib from "node:zlib";
const aes=(k,b,encrypt=false)=>{let c=(encrypt?crypto.createCipheriv:crypto.createDecipheriv)("aes-128-cbc",k,Buffer.alloc(16));c.setAutoPadding(false);return c.update(b)};
const keys=["389dcba5203c8159ecf94c9393164cc9","1017823463f468c1aa41d700b140f257"].map(x=>aes(Buffer.from(x,"hex"),Buffer.from(ps2Defaults.key,"base64"),true));
function compact(b){
 const plain=Buffer.concat([b.subarray(0,16384),...keys.map((k,i)=>aes(k,b.subarray(16384*(1+i),16384*(2+i))))]);
 return zlib.gzipSync(plain);
}
console.log(compact(fs.readFileSync("test/ENC/SLUS_203.55.ENC")).length);
import {pkg} from "./web/core.mjs";
import {loadPkgCrypto} from "./web/build-pkg.mjs";
const tree=JSON.parse(fs.readFileSync("test/config-tree.json")).tree.filter(x=>x.path.includes("/CONFIG/ENC/"));
const db={},index=new Map(tree.map(x=>[x.path.split("/").pop(),x.sha]));
const archive=await pkg(await fs.openAsBlob("test/PS2CONFIG.pkg"),globalThis.crypto,await loadPkgCrypto(fs.readFileSync("web/pkg-crypto.wasm")));
const sha=b=>crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const add=(name,b)=>{
 if(b.length!==49152||b.subarray(16,52).toString()!==ps2Defaults.contentId||sha(b)!==index.get(name))return;
 const id=name.replace(/^([A-Z]{4})_(\d{3})\.(\d{2})\.ENC$/,"$1-$2$3");
 db[id]=[compact(b).toString("base64"),index.get(name)];
 index.delete(name);
};
for(const entry of archive.entries){
 const name=entry.name.split("/").pop();
 if(index.has(name))add(name,Buffer.from(await archive.readEntry(entry)));
}
for(const name of fs.readdirSync("test/ENC"))if(index.has(name))add(name,fs.readFileSync("test/ENC/"+name));
console.log(Object.keys(db).length,index.size,[...index.keys()].slice(0,3));
fs.writeFileSync("test/missing.json",JSON.stringify([...index.keys()]));
if(db["SLUS-20355"])fs.writeFileSync("web/ps2-configs.mjs","export const configs="+JSON.stringify(db)+";\nexport const configHashes="+JSON.stringify({})+";\n");
