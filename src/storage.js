const DB='reviewmemory-v1';
export const defaults=()=>({version:1,log:[],settings:{direction:'forward',target:20,mode:'weighted'},session:null,list:null});
let db;
async function open(){if(db)return db;db=await new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});return db}
export async function read(k){const d=await open();return new Promise((resolve,reject)=>{const t=d.transaction('kv');const r=t.objectStore('kv').get(k);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
export async function write(k,v){const d=await open();return new Promise((resolve,reject)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>resolve();t.onabort=t.onerror=()=>reject(t.error||Error('保存失敗'))})}
