'use client';
import {useEffect,useState} from 'react';
import {weatherOverview} from '@/lib/weather-overview';
const retained=new Map<string,any>();
function snapshot(){return {events:[...retained.values()].flatMap(v=>v.events||[]),sources:[...retained.values()].flatMap(v=>v.sources||[])};}
export function useWorldWeather(){
 const [value,setValue]=useState(snapshot);
 useEffect(()=>{const controller=new AbortController();let running=false,retries=0,recheck:ReturnType<typeof setTimeout>,publish:ReturnType<typeof setTimeout>|undefined;
  const load=async(requested?:string[])=>{if(running||document.visibilityState==='hidden')return;running=true;try{
   let countries=requested;if(!countries){const r=await fetch('/api/world/weather',{signal:controller.signal});if(!r.ok)throw Error();countries=(await r.json() as any).countries;retries=0;}
   const refreshing:string[]=[];
   await weatherOverview(countries!,async iso=>{const r=await fetch('/api/world/weather?country='+iso,{signal:controller.signal,cache:'no-store'});if(!r.ok)throw Error();return r.json();},(iso,data)=>{
    const old=retained.get(iso);if(old?.events?.length&&!data.events?.length&&data.sources?.every((s:any)=>s.status==='error'))retained.set(iso,{...old,sources:old.sources.map((s:any)=>({...s,status:'stale',error:'Aktualisierung derzeit nicht erreichbar; letzter Stand bleibt sichtbar.'}))});else retained.set(iso,data);
    if(data.sources?.some((s:any)=>s.refreshing))refreshing.push(iso);
    // Coalesce several fast cache replies into one map update.
    if(!publish)publish=setTimeout(()=>{publish=undefined;if(!controller.signal.aborted)setValue(snapshot());},120);
   },controller.signal);
   if(refreshing.length&&retries++<6)recheck=setTimeout(()=>load(refreshing),3000);
  }catch{}finally{running=false;}};
  const visible=()=>load();load();const timer=setInterval(visible,600000);document.addEventListener('visibilitychange',visible);
  return()=>{controller.abort();clearInterval(timer);clearTimeout(recheck);clearTimeout(publish);document.removeEventListener('visibilitychange',visible);};
 },[]);return value;
}
