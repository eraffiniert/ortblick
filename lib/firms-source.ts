import {cached} from './cache';
import {parseFirms,firmsDayRange,sampleHotspots,encodeHotspots,decodeHotspots,hotspotFeatures} from './firms-model';
export async function firmsLayer(key:string,box:number[],cacheScope:string,wide:boolean){
 const result=await cached('world:firms:rolling-v2:'+cacheScope,300000,'NASA FIRMS · NOAA-20','https://firms.modaps.eosdis.nasa.gov',async()=>{
  const response=await fetch('https://firms.modaps.eosdis.nasa.gov/api/area/csv/'+encodeURIComponent(key)+'/VIIRS_NOAA20_NRT/'+(wide?'world':box.join(','))+'/'+firmsDayRange,{headers:{Accept:'text/csv','User-Agent':'OrtBlick/1.0 (private non-commercial situation dashboard)'},signal:AbortSignal.timeout(25000)});
  if(!response.ok)throw Error('NASA FIRMS antwortet mit HTTP '+response.status+(response.status===429?' · Abruflimit erreicht.':'.'));
  const text=await response.text();if(text.length>20000000)throw Error('FIRMS-Antwort überschreitet die sichere Abrufgröße.');const parsed=parseFirms(text),sample=sampleHotspots(parsed.rows);
  return {rowsBlob:encodeHotspots(sample),rawCount:parsed.rawCount,matchedCount:parsed.rows.length,todayCount:parsed.todayCount,windowFrom:parsed.windowFrom,windowTo:parsed.windowTo};
 });
 if(!result.data)return result;
 const rows=decodeHotspots(result.data.rowsBlob),features=hotspotFeatures(rows),latest=features.reduce((last,f)=>f.properties.observedAt>last?f.properties.observedAt:last,'');
 return {...result,data:{type:'FeatureCollection',features,items:[],diagnostics:{rawCount:result.data.rawCount,matchedCount:result.data.matchedCount,todayCount:result.data.todayCount,returnedCount:features.length,latestObservation:latest||null,windowFrom:result.data.windowFrom,windowTo:result.data.windowTo,calendarDaysRequested:firmsDayRange},note:'Gleitende letzte 24 Stunden (UTC), '+features.length+' Beobachtungen'+(wide?' weltweit':' im Kartenausschnitt')+'. Zwei NASA-Kalendertage werden abgefragt und auf echte Beobachtungszeit gefiltert. Maximal 30.000 räumlich verteilte Originalmesspunkte. Thermische Auffälligkeiten sind keine bestätigten Brände.'}};
}
