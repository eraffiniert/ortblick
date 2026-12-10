import {cached,json} from './cache';
import {windyParams,windyCameras,tflCameras} from './camera-model';
import type {CameraBox} from './camera-model';
export async function cameraData(b:CameraBox,secret:Record<string,any>|null,overview=false){
 const features:any[]=[],sources:any[]=[];
 if(secret){let total=0,pages=0,partial='';const unique=new Map<string,any>();
  const page=async(offset:number)=>{const response=await fetch('https://api.windy.com/webcams/api/v3/webcams?'+windyParams(b,offset,overview),{headers:{'x-windy-api-key':secret.key},signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('Windy Webcams API: HTTP '+response.status+(response.status===401||response.status===403?' · Webcams-v3-Key und Freigabe prüfen.':response.status===429?' · Abruflimit erreicht.':'.'));return response.json() as Promise<any>;};
  try{const first=await page(0);for(const f of windyCameras(first,b))unique.set(f.id,f);pages=1;total=Number(first.total)||first.webcams.length;
   const offsets=Array.from({length:first.webcams.length<50?0:Math.max(0,Math.ceil(Math.min(total,1000)/50)-1)},(_,i)=>(i+1)*50);
   for(let i=0;i<offsets.length;i+=3){const batch=await Promise.allSettled(offsets.slice(i,i+3).map(page));for(const result of batch){if(result.status==='fulfilled'){for(const f of windyCameras(result.value,b))unique.set(f.id,f);pages++;}else partial=result.reason instanceof Error?result.reason.message:'Windy derzeit nicht erreichbar.';}if(partial)break;}
  }catch(e){partial=e instanceof Error?e.message:'Windy derzeit nicht erreichbar.';}

  features.push(...unique.values());sources.push({id:'windy',status:partial?(features.length?'stale':'error'):'ok',count:unique.size,total,pages,error:partial,limited:total>1000});
 }else sources.push({id:'windy',status:'unconfigured',count:0,note:'Weltweite Webcams: Windy-Webcams-v3-Key in den Einstellungen hinterlegen.'});
 // Regional providers are independent: a missing Windy key must not suppress public traffic cameras.
 if(b[0]<.5&&b[2]>-.6&&b[1]<51.8&&b[3]>51.25){const t=await cached('world:cameras:tfl:v1',120000,'Transport for London','https://tfl.gov.uk/traffic/status/',async()=>tflCameras(await json('https://api.tfl.gov.uk/Place/Type/JamCam'),[-.6,51.25,.5,51.8]));features.push(...(t.data||[]).filter((f:any)=>{const [x,y]=f.geometry.coordinates;return x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3];}));sources.push({id:'tfl',status:t.status,count:(t.data||[]).length,error:t.error});}
 const notes=sources.map(s=>s.id==='windy'?(s.status==='unconfigured'?s.note:`Windy.com: ${s.count} aktive Kameras${s.total?' von '+s.total+' Treffern':''}${s.limited?' · API-Ausgabe auf 1.000 begrenzt':''}${s.error?' · '+s.error:''}`):`TfL JamCams: ${s.status==='ok'?'öffentliche Verkehrskameras':s.error||s.status}`);
 if(!features.length&&sources.some(s=>s.status==='error'))throw Error(notes.join(' · '));
 return {type:'FeatureCollection',features,items:[],sources,note:notes.join(' · ')+(overview?' · Weltübersicht mit begrenztem Katalog, keine vollständige weltweite Kameraabdeckung. Vorschaubilder werden erst im Nahbereich geladen.':'')+'. Ab Zoomstufe 11 erscheinen kleine Vorschaubilder; überlappende Bilder bleiben als auswählbare Kamerasymbole erhalten. API-Verfügbarkeit kann von der Windy-Website abweichen.'};
}
