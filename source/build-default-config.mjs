import fs from "node:fs";
import crypto from "node:crypto";
import {gunzipSync,gzipSync} from "node:zlib";
import {configs} from "./web/ps2-configs.mjs";
import {ps2Defaults} from "./web/ps2-defaults.mjs";
const block=16384;
const b=Buffer.alloc(block*3);
const source=gunzipSync(Buffer.from(configs["SLUS-29194"][0],"base64"));
source.copy(b,0,0,block);
if(b.readUInt32BE(140)!==16)throw Error("CONFIG header");
b.writeUInt32LE(0x3d,2*block);
b.writeUInt32LE(0x4457,2*block+4);
function enc(k,data){
 const cipher=crypto.createCipheriv("aes-128-cbc",k,Buffer.alloc(16));
 cipher.setAutoPadding(false);
 return Buffer.concat([cipher.update(data),cipher.final()]);
}
const encrypt=(key,data)=>enc(enc(Buffer.from(key,"hex"),Buffer.from(ps2Defaults.key,"base64")),data);
const payload=encrypt("1017823463f468c1aa41d700b140f257",b.subarray(2*block));
crypto.createHash("sha1").update(payload).digest().copy(b,block);
const compact=gzipSync(b).toString("base64");
encrypt("389dcba5203c8159ecf94c9393164cc9",b.subarray(block,2*block)).copy(b,block);
payload.copy(b,2*block);
const hash=crypto.createHash("sha1").update("blob 49152\0").update(b).digest("hex");
const path="web/ps2-configs.mjs";
fs.writeFileSync(path,fs.readFileSync(path,"utf8").split("\n")[0]+"\nexport const defaultConfig="+JSON.stringify([compact,hash])+";\n");
