import {normaliseOrbitElements} from './orbit-model.ts';
const interval=7200000,chunkSize=700;
// Publish the small manifest only after all chunks exist. D1 rows stay below 2 MB.
export async function orbitDataset(db:any,group:'active'|'stations'|'visual',fetcher:typeof fetch=fetch){
 const now=Date.now(),key='world:orbits:v2:'+group,lease='world:orbits:attempt:'+group;
 const [halted,old,attempt]=await Promise.all([
  db.prepare('SELECT payload FROM runtime_state WHERE key=?').bind('world:orbits:halt').first(),
  db.prepare('SELECT payload,fetched_at,expires_at FROM source_cache WHERE key=?').bind(key).first(),
  db.prepare('SELECT payload,updated_at FROM runtime_state WHERE key=?').bind(lease).first()
 ]);
 let previousElements:any[]=[];if(old){try{const manifest=JSON.parse(old.payload);if(Array.isArray(manifest))previousElements=manifest;else{const chunks=await Promise.all(manifest.keys.map((k:string)=>db.prepare('SELECT payload FROM source_cache WHERE key=?').bind(k).first()));if(chunks.some((r:any)=>!r))throw Error();previousElements=chunks.flatMap((r:any)=>JSON.parse(r.payload));}}catch{previousElements=[];}}
 const previous=()=>({elements:previousElements,fetchedAt:old?.fetched_at??null});
 if(halted||attempt?.payload&&JSON.parse(attempt.payload).halt)return {...previous(),status:previousElements.length?'stale':'error',error:'CelesTrak-Abruf nach Anbieterfehler angehalten. Quelle ausdrücklich erneut prüfen.'};
 if(previousElements.length&&old.expires_at>now)return {...previous(),status:'ok'};
 const acquired=await db.prepare("INSERT INTO runtime_state (key,payload,updated_at) VALUES (?,'{}',?) ON CONFLICT(key) DO UPDATE SET payload='{}',updated_at=excluded.updated_at WHERE updated_at<?").bind(lease,now,now-interval).run();
 if(!acquired.meta.changes)return {...previous(),status:previousElements.length?'stale':'loading',refreshing:!!attempt&&now-attempt.updated_at<30000,error:previousElements.length?'Bahndaten werden gemäß Quellenintervall erneuert.':'Nächster zulässiger Quellenabruf später verfügbar.'};
 try{
  const r=await fetcher('https://celestrak.org/NORAD/elements/gp.php?GROUP='+group+'&FORMAT=JSON',{headers:{Accept:'application/json','User-Agent':'OrtBlick/1.0 (private non-commercial orbit viewer)'},signal:AbortSignal.timeout(25000),redirect:'manual'});
  if(r.status!==200){await db.prepare('INSERT INTO runtime_state (key,payload,updated_at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET payload=excluded.payload,updated_at=excluded.updated_at').bind('world:orbits:halt',JSON.stringify({status:r.status,group}),Date.now()).run();await db.prepare('UPDATE runtime_state SET payload=? WHERE key=?').bind(JSON.stringify({halt:true,status:r.status}),lease).run();throw Error('CelesTrak: HTTP '+r.status+' · automatischer Abruf angehalten.');}
  const text=await r.text();if(text.length>20000000)throw Error('Bahnkatalog über 20 MB.');const elements=normaliseOrbitElements(JSON.parse(text));if(!elements.length)throw Error('Leerer Bahnkatalog.');
  const stamp=Date.now(),keys:string[]=[];
  for(let i=0;i<elements.length;i+=chunkSize){const chunkKey=key+':chunk:'+stamp+':'+i/chunkSize;keys.push(chunkKey);await db.prepare('INSERT INTO source_cache (key,payload,fetched_at,expires_at) VALUES (?,?,?,?)').bind(chunkKey,JSON.stringify(elements.slice(i,i+chunkSize)),stamp,stamp+86400000).run();}
  await db.prepare('INSERT INTO source_cache (key,payload,fetched_at,expires_at) VALUES (?,?,?,?) ON CONFLICT(key) DO UPDATE SET payload=excluded.payload,fetched_at=excluded.fetched_at,expires_at=excluded.expires_at').bind(key,JSON.stringify({keys,count:elements.length}),stamp,stamp+interval).run();
  await db.prepare('DELETE FROM source_cache WHERE key LIKE ? AND expires_at<?').bind('world:orbits:v2:%:chunk:%',stamp).run();
  return {elements,status:'ok',fetchedAt:stamp};
 }catch(e){return {...previous(),status:previousElements.length?'stale':'error',error:e instanceof Error?e.message:'Bahnquelle nicht erreichbar.'};}
}
export async function satelliteCatalogue(db:any){const r=await orbitDataset(db,'active');return {elements:r.elements,catalogueCount:r.elements.length,sources:[{...r,elements:undefined,id:'celestrak-active',name:'CelesTrak · alle aktiven Satelliten'}],note:'Gesamter öffentlicher ACTIVE-Katalog einschließlich Raumstationen und Starlink. Keine künstliche Begrenzung auf helle Satelliten. Veraltete, ungültige oder nicht propagierbare Bahnen werden ausgeschlossen. Die Erde verdeckt Objekte auf der Rückseite. Positionen werden lokal sekündlich mit SGP4 berechnet; keine Live-Telemetrie. Bahndaten frühestens alle zwei Stunden.'};}
