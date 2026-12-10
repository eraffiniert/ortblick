import {json,cached} from './cache';
import {normalisePublicAircraft} from './public-aircraft-model';
import {openSkyClient} from './opensky';
let lolBackoff=0,fiBackoff=0,fiNext=0;
export async function publicAircraft(b:[number,number,number,number],openSkyAgreement=false){
 const lat=Math.round((b[1]+b[3])/2*2)/2,lon=Math.round((b[0]+b[2])/2*2)/2;
 let issue='';
 if(Date.now()>=fiBackoff){const r=await cached('world:adsb-fi:v3:'+lat+':'+lon,12000,'adsb.fi','https://adsb.fi',async()=>{
   const delay=Math.max(0,fiNext-Date.now());fiNext=Date.now()+delay+1100;if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
   const response=await fetch(`https://opendata.adsb.fi/api/v3/lat/${lat}/lon/${lon}/dist/250`,{headers:{'User-Agent':'OrtBlick/1.0 (private non-commercial dashboard; https://ortblick.enboh.chatgpt.site)',Accept:'application/json'},signal:AbortSignal.timeout(15000)});
   if(!response.ok){const retry=Number(response.headers.get('Retry-After'));fiBackoff=Date.now()+Math.max(120,Number.isFinite(retry)?retry:0)*1000;throw Error('adsb.fi: HTTP '+response.status);}
   return normalisePublicAircraft(await response.json(),'adsb.fi');
  });
  if(r.status==='ok')return {features:r.data||[],fetchedAt:r.fetchedAt,source:'adsb.fi',coverage:{lat,lon,radiusNm:250},note:'Öffentliche regionale Flugpositionen · adsb.fi · bis 250 Seemeilen um das Kartenzentrum. Neue Positionen werden etwa alle 15 Sekunden geprüft. Empfangsabdeckung ist unvollständig; keine globale Vollabdeckung.'};
  issue=r.error||r.status;fiBackoff=Math.max(fiBackoff,Date.now()+120000);
 }

 if(Date.now()>=lolBackoff){const r=await cached('world:public-aircraft:v1:'+lat+':'+lon,12000,'adsb.lol','https://www.adsb.lol',async()=>normalisePublicAircraft(await json(`https://api.adsb.lol/v2/point/${lat}/${lon}/250`,15000)));
  if(r.status==='ok')return {features:r.data||[],fetchedAt:r.fetchedAt,source:'adsb.lol',coverage:{lat,lon,radiusNm:250},note:'Öffentliche regionale Flugübersicht · adsb.lol · ODbL · bis 250 Seemeilen um das Kartenzentrum, keine globale Vollabdeckung.'};
  issue=[issue,r.error||r.status].filter(Boolean).join(' · ');if(issue.includes('429'))lolBackoff=Date.now()+300000;
 }else issue=[issue,'adsb.lol: Abruflimit, automatischer Neuversuch nach Wartezeit.'].filter(Boolean).join(' · ');
 if(!openSkyAgreement)throw Error('Öffentliche Flugquelle: '+issue);
 // Documented unauthenticated /states/all, independently rate-limited by OpenSky.
 // Only during token service outages / regional overview, never after an
 // authenticated 401/403/429. Small area costs one credit; 60 s source cache.
 const centerLat=Math.max(-82.5,Math.min(82.5,Math.round(lat))),centerLon=Math.max(-177.5,Math.min(177.5,Math.round(lon)));
 const box:[number,number,number,number]=[centerLon-2.5,centerLat-2.5,centerLon+2.5,centerLat+2.5];
 const r=await cached('world:opensky-public:v1:'+box.join(','),60000,'OpenSky Network · öffentlicher Notbetrieb','https://openskynetwork.github.io/opensky-api/rest.html',()=>openSkyClient.anonymousStates(box));
 if(r.status!=='ok')throw Error('Öffentliche Flugquellen: '+issue+' · '+(r.error||r.status));
 const features=(r.data?.states||[]).filter((s:any)=>Number.isFinite(s[5])&&Number.isFinite(s[6])).map((s:any)=>({type:'Feature',id:'air:'+s[0],geometry:{type:'Point',coordinates:[s[5],s[6]]},properties:{id:'air:'+s[0],kind:'aircraft',title:s[1]?.trim()||s[0],heading:s[10]||0,observedAt:s[3]?new Date(s[3]*1000).toISOString():null,speed:s[9]===null?null:Math.round(s[9]*3.6),unit:'km/h',altitude:s[13]??s[7],source:'OpenSky Network · öffentlicher Notbetrieb',url:'https://opensky-network.org',description:'Öffentlich dokumentierte ADS-B-/MLAT-Abfrage. Beobachtete Position, keine geschätzte Bewegung. Begrenztes Tageskontingent; Cache 60 Sekunden.'}}));
 return {features,fetchedAt:r.fetchedAt,source:'OpenSky Network · öffentlicher Notbetrieb',coverage:{lat:centerLat,lon:centerLon,bbox:box},note:'OpenSky · öffentlicher Notbetrieb, da Anmeldung gestört und '+issue+' Ausschnitt 5° × 5° um '+centerLat+' / '+centerLon+', Prüfung einmal pro Minute. Öffentliches Tageskontingent; Empfangslücken möglich.'};
}
