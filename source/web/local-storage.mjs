const MB=1024**2;
const memoryLimit=384*MB;
function storageError(){
  const error=new Error(globalThis.document?.documentElement.lang==="ar"
    ?"تعذّر فتح مساحة تخزين للملف الكبير. جرّب اختيار مجلد للحفظ أو افتح الصفحة عبر HTTPS."
    :"No storage is available for this large game. Choose an output folder or open the page over HTTPS.");
  error.code="PS3_STORAGE_UNAVAILABLE";
  return error;
}
function tempMemory(){
  const parts=[];
  let used=0;
  return {async write(data){
    used+=data.byteLength;
    if(used>memoryLimit)throw storageError();
    parts.push(data);
  },async finish(){
    const result=new Blob(parts);parts.length=0;return result;
  },async dispose(){parts.length=0;}};
}
function request(operation){
  return new Promise((resolve,reject)=>{
    operation.onsuccess=()=>resolve(operation.result);
    operation.onerror=()=>reject(operation.error);
  });
}
function committed(transaction){
  return new Promise((resolve,reject)=>{
    transaction.oncomplete=resolve;
    transaction.onabort=()=>reject(transaction.error??Error("Storage transaction was cancelled"));
    transaction.onerror=()=>reject(transaction.error);
  });
}
async function diskStreams(root,needsStage,id) {
  const name="ps3disc-"+id, directory=await root.getDirectoryHandle(name,{create:true});
  let stage, output;
  async function stream(filename){
    const handle=await directory.getFileHandle(filename,{create:true});
    const writer=await handle.createWritable();
    let closed=false, removed=false;
    return {
      write:data=>writer.write(data),
      async finish(){await writer.close();closed=true;return handle.getFile();},
      async dispose(){
        if(removed)return;
        removed=true;
        if(!closed){try{await writer.abort();}catch{} closed=true;}
        try{await directory.removeEntry(filename);}catch{}
      }
    };
  }
  async function dispose(){
    await stage?.dispose();await output?.dispose();
    await root.removeEntry(name,{recursive:true}).catch(()=>{});
  }
  try{
    if(needsStage)stage=await stream("disc.enc");
    output=await stream("result.pkg");
    return {stage,output,dispose,kind:"files"};
  }catch(error){await dispose();throw error;}
}
async function databaseStreams(factory,needsStage,id){
  const name="ps3disc-"+id, opening=factory.open(name,1);
  opening.onupgradeneeded=()=>{
    if(needsStage)opening.result.createObjectStore("disc");
    opening.result.createObjectStore("output");
  };
  const database=await request(opening);
  let disposed=false;
  function stream(key,asBlob){
    const offsets=[];
    let length=0, removed=false;
    const get=i=>request(database.transaction(key,"readonly").objectStore(key).get(i));
    return {
      async write(bytes){
        const transaction=database.transaction(key,"readwrite");
        const save=committed(transaction);
        transaction.objectStore(key).put(new Blob([bytes]),offsets.length);
        await save;
        offsets.push({start:length,end:length+bytes.byteLength});
        length+=bytes.byteLength;
      },
      async finish(){
        if(asBlob){
          const parts=[];
          for(let i=0;i<offsets.length;i++)parts.push(await get(i));
          return new Blob(parts);
        }
        return {size:length,slice(start,end){
          return {async arrayBuffer(){
            const parts=[];
            let low=0,high=offsets.length;
            while(low<high){
              const middle=Math.floor((low+high)/2);
              if(offsets[middle].end<=start)low=middle+1;
              else high=middle;
            }
            for(let i=low;i<offsets.length && offsets[i].start<end;i++){
              const item=offsets[i], blob=await get(i);
              parts.push(blob.slice(Math.max(0,start-item.start),Math.min(item.end,end)-item.start));
            }
            return new Blob(parts).arrayBuffer();
          }};
        }};
      },
      async dispose(){
        if(removed || disposed)return;
        removed=true;
        const transaction=database.transaction(key,"readwrite");
        const done=committed(transaction);
        transaction.objectStore(key).clear();
        await done;
        offsets.length=0;
      }
    };
  }
  return {stage:needsStage?stream("disc",false):undefined,output:stream("output",true),kind:"indexeddb",
    async dispose(){
      if(disposed)return;
      disposed=true;
      database.close();
      await request(factory.deleteDatabase(name));
    }
  };
}

export async function storage(size,needsStage=true,{directory,runtime=globalThis}={}){
  const id=runtime.crypto.randomUUID();
  if(directory)return diskStreams(directory,needsStage,id);
  try{
    const root=await runtime.navigator.storage.getDirectory();
    return await diskStreams(root,needsStage,id);
  }catch{}
  if(size>memoryLimit/3 && runtime.indexedDB){
    try{
      const disk=await databaseStreams(runtime.indexedDB,needsStage,id);
      return disk;
    }catch{}
  }
  if(size>320*MB)throw storageError();
  const stage=needsStage?tempMemory():undefined,output=tempMemory();
  return {stage,output,kind:"memory",async dispose(){await stage?.dispose();await output.dispose();}};
}

