import {firmsLayer} from './firms-source';
import {exchangeAircraft} from './adsb-exchange';
import {cameraData} from './world-cameras';
import {sampleAis} from './ais-stream';
import {openSkyClient} from './opensky';
import {cached,json,missing} from './cache';
import {worldSecret} from './world-secrets';
import {textOnly} from './world-model';
type Bbox=[number,number,number,number];
const point=(id:string,lon:number,lat:number,p:any)=>({type:'Feature',id,geometry:{type:'Point',coordinates:[lon,lat]},properties:{id,...p}});
const fc=(features:any[],items:any[]=[],note='')=>({type:'FeatureCollection',features,items,note});
async function response(url:string,init:RequestInit={}){const r=await fetch(url,{...init,signal:AbortSignal.timeout(18000)});if(!r.ok)throw Error('Anbieter antwortet mit HTTP '+r.status+(r.status===429?' · Abruflimit erreicht, später erneut versuchen.':'.'));return r;}
const activeAis=new Set<string>();
export async function collectAis(key:string,b:Bbox){const d=await sampleAis(key,b);return {...fc(d.features,[],d.features.length?'Fortlaufender AIS-Empfang verfügbar.':'Abonnement bestätigt; im Empfangsfenster noch keine Schiffsposition eingetroffen.'),diagnostics:{confirmed:d.confirmed,frames:d.frames,ms:d.ms}};}
export async function telemetry(kind:string,user:string,b:Bbox,country?:string,query?:string){const exchange=kind==='aircraft'?await worldSecret(user,'adsbexchange'):null;const base=kind==='aircraft'?(exchange?'adsbexchange':'opensky'):kind==='ships'?'aisstream':kind==='cameras'?'windy':kind==='fires'?'firms':null;const secret=base?await worldSecret(user,base):null;
 if(base&&!secret&&kind!=='cameras')return missing(base,'','Zugang in Einstellungen → Weltlage · Datenzugänge hinterlegen.');
 const wide=b[2]-b[0]>45||b[3]-b[1]>35;if(kind==='fires'&&wide)b=[-180,-90,180,90];if(kind==='cameras'&&wide)b=[-180,-85,180,85];
 if(kind==='cameras'&&!wide){const pad=Math.max(.005,Math.min(.1,Math.max(b[2]-b[0],b[3]-b[1])*.15));b=[Math.max(-180,Math.floor((b[0]-pad)*100)/100),Math.max(-85,Math.floor((b[1]-pad)*100)/100),Math.min(180,Math.ceil((b[2]+pad)*100)/100),Math.min(85,Math.ceil((b[3]+pad)*100)/100)];}
 const box=b.map(n=>Math.round(n*(kind==='cameras'?10000:1000))/(kind==='cameras'?10000:1000)).join(','),privateScope=base?':'+user+':'+secret?.__revision:'',key='world:overlay:'+(kind==='aircraft'?'v7:':kind==='cameras'?'v4:':'v1:')+kind+privateScope+':'+box;
 
 if(kind==='fires')return firmsLayer(secret!.key,b,privateScope+':'+box,wide);
 if(['infrastructure'].includes(kind)&&(b[2]-b[0]>45||b[3]-b[1]>35))return {data:fc([],[],'Für diese Ebene näher heranzoomen. Abruf erfolgt nur für den sichtbaren Ausschnitt.'),status:'unsupported',source:kind,url:'',fetchedAt:null,note:'Bitte näher heranzoomen.'};
 const ttl=kind==='aircraft'?15000:kind==='ships'?20000:kind==='cameras'?(wide?600000:240000):kind==='infrastructure'?86400000:300000;
 return cached(key,ttl,kind,'',async()=>{
  if(kind==='aircraft'){
   if(exchange)return exchangeAircraft(exchange.key,b);
   if(!secret)return missing('OpenSky','','Flugquelle in Einstellungen → Weltlage · Datenzugänge einrichten.');
   if(!secret.agreement)throw Error('OpenSky-Nutzungsvereinbarung fehlt.');
   const center=[(b[0]+b[2])/2,(b[1]+b[3])/2],wide=(b[2]-b[0])*(b[3]-b[1])>100;
   const box:Bbox=wide?[Math.max(-180,center[0]-4),Math.max(-85,center[1]-3),Math.min(180,center[0]+4),Math.min(85,center[1]+3)]:b;
   const d=await openSkyClient.states(user,secret as any,box);
   return fc((d.states||[]).filter((s:any)=>Number.isFinite(s[5])&&Number.isFinite(s[6])).slice(0,3000).map((s:any)=>point('air:'+s[0],s[5],s[6],{kind,title:s[1]?.trim()||s[0],heading:s[10]||0,observedAt:s[3]?new Date(s[3]*1000).toISOString():null,speed:s[9]===null?null:Math.round(s[9]*3.6),unit:'km/h',altitude:s[13]??s[7],altitudeReference:Number.isFinite(s[13])?'geometrische Quellenhöhe':'barometrische Quellenhöhe (Näherung)',source:'OpenSky Network',url:'https://opensky-network.org',description:'ADS-B / MLAT · Transponder '+s[0]+(s[8]?' · am Boden':'')})),[],wide?'OpenSky · regionaler Ausschnitt um das Kartenzentrum, keine globale Vollabdeckung.':'OpenSky · letzte empfangene Positionen. Empfangslücken sind möglich.');
  }
  if(kind==='ships'){if(activeAis.has(user))throw Error('AIS-Abfrage läuft bereits. Erneuter Versuch im nächsten Zyklus.');activeAis.add(user);try{return await collectAis(secret!.key,b);}finally{activeAis.delete(user);}}
  if(kind==='cameras')return cameraData(b,secret,wide);

  if(kind==='infrastructure'){if(b[2]-b[0]>5||b[3]-b[1]>5)return fc([],[],'Für Infrastruktur auf einen Ausschnitt unter etwa 5° heranzoomen.');const q=`[out:json][timeout:15];(nwr["aeroway"="aerodrome"](${b[1]},${b[0]},${b[3]},${b[2]});nwr["harbour"="yes"](${b[1]},${b[0]},${b[3]},${b[2]});nwr["power"~"^(plant|substation|line)$"](${b[1]},${b[0]},${b[3]},${b[2]}););out center geom 1200;`;const d:any=await (await response('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:q})})).json();const features=(d.elements||[]).slice(0,1200).flatMap((x:any)=>{const t=x.tags||{},category=t.power?'energy':t.aeroway?'airport':'port',p={kind:'infrastructure',category,title:textOnly(t.name||({energy:'Energieinfrastruktur',airport:'Flughafen',port:'Hafen'})[category],150),source:'OpenStreetMap',url:`https://www.openstreetmap.org/${x.type}/${x.id}`,description:'Kartierter Bestand. Betriebsstatus und Vollständigkeit sind nicht bestätigt.'};if(t.power==='line'&&x.geometry?.length>1)return [{type:'Feature',id:'osm:'+x.id,geometry:{type:'LineString',coordinates:x.geometry.map((c:any)=>[c.lon,c.lat])},properties:{id:'osm:'+x.id,...p}}];const lon=x.lon??x.center?.lon,lat=x.lat??x.center?.lat;return Number.isFinite(lon)&&Number.isFinite(lat)?[point('osm:'+x.id,lon,lat,p)]:[];});return fc(features,[],'© OpenStreetMap contributors · ODbL. Maximal 1.200 Objekte, kein vollständiges Infrastrukturregister.');}
  throw Error('Unbekannte Datenebene.');
 });
}
