import {canDeferWork,deferWork,withoutBackgroundWork} from './background-work';
import {AsyncLocalStorage} from 'node:async_hooks';import {shouldReloadCache} from './freshness';
import { env } from 'cloudflare:workers';
import type {Envelope} from './types';
const refreshPolicy=new AsyncLocalStorage<boolean>();
export function withRefresh<T>(force:boolean,action:()=>Promise<T>){return refreshPolicy.run(force,action);}
const flights=new Map<string,Promise<Envelope>>();
const failures=new Map<string,number>();
const failureMessages=new Map<string,string>();
export async function cached<T=any>(key:string,ttl:number,source:string,url:string,loader:()=>Promise<T>):Promise<Envelope<T>> {
  let old:any=null;try{old=await env.DB!.prepare('SELECT payload, fetched_at, expires_at FROM source_cache WHERE key = ?').bind(key).first();}catch{}
  if(failures.has(key)&&Date.now()-failures.get(key)!<120_000)return {data:old?JSON.parse(old.payload):null,status:old?'stale':'error',fetchedAt:old?.fetched_at??null,checkedAt:Date.now(),nextCheckAt:failures.get(key)!+120000,cacheState:'retry',source,url,error:failureMessages.get(key)||'Die Quelle ist derzeit nicht erreichbar. Erneuter Versuch folgt automatisch.'};
  if(old&&!shouldReloadCache(old.fetched_at,old.expires_at,ttl,!!refreshPolicy.getStore()||failures.has(key)))return {data:JSON.parse(old.payload),status:'ok',fetchedAt:old.fetched_at,checkedAt:Date.now(),nextCheckAt:old.expires_at,cacheState:'cached',source,url,...(refreshPolicy.getStore()?{refreshNote:ttl>=86400000?'Stammdaten folgen dem Quellenintervall.':'Kürzlich abgerufen. Wiederholte manuelle Abrufe sind auf einen Versuch je 30 Sekunden begrenzt.'}:{})};
  const previous=()=>({data:JSON.parse(old.payload),status:'stale' as const,fetchedAt:old.fetched_at,checkedAt:Date.now(),nextCheckAt:Date.now()+3000,cacheState:'retry' as const,refreshing:true,source,url,error:'Letzter Datenstand · Aktualisierung läuft im Hintergrund.'});
  if(flights.has(key)){if(old&&ttl>=60000&&canDeferWork()){deferWork(flights.get(key)!);return previous();}return flights.get(key)!;}
  const flight=(async()=>{try { const data=await withoutBackgroundWork(loader);const now=Date.now();try{await env.DB!.prepare('INSERT INTO source_cache (key,payload,fetched_at,expires_at) VALUES (?,?,?,?) ON CONFLICT(key) DO UPDATE SET payload=excluded.payload,fetched_at=excluded.fetched_at,expires_at=excluded.expires_at').bind(key,JSON.stringify(data),now,now+ttl).run();}catch{}failures.delete(key);failureMessages.delete(key);return {data,status:'ok',fetchedAt:now,checkedAt:now,nextCheckAt:now+ttl,cacheState:'updated',source,url} as Envelope<T>;
  }catch(e){failures.set(key,Date.now());if(e instanceof Error&&!['AbortError','TimeoutError'].includes(e.name))failureMessages.set(key,e.message.startsWith('internal error')?'Die Verbindung zur Quelle ist vorübergehend gestört.':e.message);return {data:old?JSON.parse(old.payload):null,status:old?'stale':'error',fetchedAt:old?.fetched_at??null,checkedAt:Date.now(),nextCheckAt:Date.now()+120000,cacheState:'retry',source,url,error:e instanceof Error?(e.name==='TimeoutError'||e.name==='AbortError'?'Zeitüberschreitung beim Abruf der Quelle.':e.message.startsWith('internal error')?'Die Verbindung zur Quelle ist vorübergehend gestört.':e.message):'Datenabruf fehlgeschlagen'} as Envelope<T>;}finally{flights.delete(key);}})();flights.set(key,flight);if(old&&ttl>=60000&&canDeferWork()){deferWork(flight);return previous();}return flight;
}
export async function json(url:string,timeout=12000) { const r=await fetch(url,{headers:{'User-Agent':'OrtBlick/1.0 (private non-commercial dashboard; https://ortblick.enboh.chatgpt.site)','Accept':'application/json'},signal:AbortSignal.timeout(timeout)});if(!r.ok)throw new Error(`Quelle antwortet mit HTTP ${r.status}.`);return r.json() as Promise<any>; }
export function missing(source:string,url:string,note:string):Envelope { return {data:null,status:'unconfigured',fetchedAt:null,source,url,note}; }
