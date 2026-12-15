export async function prepareRetroSelf(launcher){
  if(launcher.size!==56160)throw Error("RetroXMB EBOOT size");
  const digest=new Uint8Array(await crypto.subtle.digest("SHA-256",await launcher.arrayBuffer()));
  const hash=Array.from(digest,b=>b.toString(16).padStart(2,"0")).join("");
  if(hash!=="f6ca039d178ab4be042e1787cb8ef3ca940ac29af5824ca882e13015e0b63644")
    throw Error("RetroXMB EBOOT checksum");
  return launcher;
}
