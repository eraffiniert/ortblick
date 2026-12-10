import {normalisePublicAircraft} from './public-aircraft-model.ts';
export async function exchangeAircraft(key:string,b:[number,number,number,number],fetcher:typeof fetch=fetch){
 const lat=Math.round((b[1]+b[3])/2*10)/10,lon=Math.round((b[0]+b[2])/2*10)/10;
 const r=await fetcher(`https://adsbexchange-com1.p.rapidapi.com/v2/lat/${lat}/lon/${lon}/dist/100/`,{headers:{'X-RapidAPI-Key':key,'X-RapidAPI-Host':'adsbexchange-com1.p.rapidapi.com','Accept-Encoding':'gzip',Accept:'application/json'},signal:AbortSignal.timeout(20000)});
 if(!r.ok){try{await r.body?.cancel();}catch{}throw Error(r.status===401||r.status===403?'ADS-B Exchange: RapidAPI-Key oder aktives ADSBexchange.com-Abonnement nicht freigeschaltet (HTTP '+r.status+').':r.status===429?'ADS-B Exchange: Abrufkontingent erreicht (HTTP 429).':'ADS-B Exchange: Anbieterfehler HTTP '+r.status+'.');}
 const features=normalisePublicAircraft(await r.json(),'adsbexchange');return {type:'FeatureCollection',features,items:[],note:'ADS-B Exchange · regionale Abfrage bis 100 Seemeilen um das Kartenzentrum. Letzte empfangene Positionen; Abdeckung und Abrufkontingent hängen vom Anbieter ab.',coverage:{lat,lon,radiusNm:100}};
}
