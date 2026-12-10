const names:Record<string,string>={war:'Bewaffneter Konflikt · datiert',satellites:'Satellit · berechnet',travel:'Reisehinweis',flood:'Hochwasser',weather:'Wetterwarnung',tsunami:'Tsunami',storm:'Sturm / Zyklon',volcano:'Vulkan / Asche',earthquake:'Erdbeben',conflict:'Konflikt / Unruhe',health:'Gesundheitsbericht',fires:'Thermischer Hotspot',fire:'Brandereignis',ships:'Schiff',aircraft:'Flugzeug',cameras:'Kamera',infrastructure:'Infrastruktur',airport:'Flughafen',port:'Hafen',energy:'Energieanlage'};
const concise=(v:unknown,max:number)=>String(v||'').replace(/\s+/g,' ').trim().slice(0,max);
export function hoverRows(features:any[],now=Date.now()){
 const seen=new Set<string>(),rows:{title:string;detail:string}[]=[];
 for(const feature of features){const p=feature.properties||feature,group=p.point_count?Number(p.point_count):0,key=group?feature.source+':'+p.cluster_id:String(p.id||p.areaId||p.title||p.name);
  if(seen.has(key))continue;seen.add(key);
  const kind=p.category||p.kind,type=names[kind]||'',expiry=Date.parse(p.expires||''),time=Number.isFinite(expiry)?(expiry>now?'bis ':'abgelaufen ')+new Date(expiry).toLocaleString('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
  const geometry=p.method==='area-reference'?'Gebiets-Referenzpunkt':p.method==='source-model'?'Modellgebiet':p.method==='derived-buffer'?'abgeleiteter Bereich':p.method==='administrative'?'zugeordnetes Teilgebiet':p.areaId?'Originalfläche':'';
  rows.push({title:concise(group?group+' '+(type||'Ereignisse')+' · Gruppe':p.title||p.name||type,100),detail:concise([type,geometry,time,p.source,Number.isFinite(Number(p.altitude))&&p.altitude!==null?Math.round(p.altitude/100)/10+' km Höhe':'',p.levelText,p.kind==='fires'?'Satellitenbeobachtung, kein bestätigter Brand':'',!type?p.label:''].filter(Boolean).join(' · '),180)});
 }
 return {rows:rows.slice(0,4),remaining:Math.max(0,rows.length-4)};
}
