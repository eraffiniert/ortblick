// Completed sources are published immediately. The slowest provider controls
// only the final update, never the first useful result.
export async function progressiveResults<T,R>(jobs:(()=>Promise<T>)[],build:(slots:(T|undefined)[],loading:boolean)=>R,update?:(value:R)=>void){
 const slots:(T|undefined)[]=new Array(jobs.length);let remaining=jobs.length;
 update?.(build(slots,true));
 await Promise.all(jobs.map(async(job,i)=>{slots[i]=await job();remaining--;update?.(build(slots,remaining>0));}));
 return build(slots,false);
}
export async function readNewsResponse(response:Response,update:(value:any)=>void){
 if(!response.ok){const d:any=await response.json().catch(()=>({}));throw Error(d.error||'Nachrichten sind derzeit nicht erreichbar.');}
 if(!response.headers.get('content-type')?.includes('application/x-ndjson')){const d=await response.json();update(d);return d;}
 const reader=response.body?.getReader();if(!reader)throw Error('Nachrichtenstream nicht verfügbar.');const decoder=new TextDecoder();let pending='',last:any;
 const line=(s:string)=>{if(!s.trim())return;const value=JSON.parse(s);if(value.error)throw Error(value.error);last=value;update(value);};
 try{while(true){const part=await reader.read();pending+=decoder.decode(part.value,{stream:!part.done});const lines=pending.split('\n');pending=lines.pop()||'';for(const s of lines)line(s);if(part.done)break;}if(pending.trim())line(pending);if(!last)throw Error('Leerer Nachrichtenstream.');return last;}finally{reader.releaseLock();}
}

// Only preserve an existing same-place feed during an empty initial snapshot.
// A shorter, newly balanced result must replace it, rather than freezing old headlines.
export function newsSnapshot(previous:any,incoming:any,scope:string){
 if(incoming?.scope!==scope)return previous?.scope===scope?previous:null;
 if(incoming.loading&&!incoming.data?.length&&previous?.scope===scope&&previous.data?.length)return {...previous,loading:true,refreshing:true};
 return incoming;
}
