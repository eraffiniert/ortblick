import {trafficKey} from './integrations';
export async function nightMapTile(user:string,z:number,x:number,y:number){const key=await trafficKey(user);if(!key)return new Response('TomTom Map Display ist nicht konfiguriert.',{status:409});try{
 const q=new URLSearchParams({key,language:'de-DE',tileSize:'256'});
 const r=await fetch(`https://api.tomtom.com/map/1/tile/hybrid/night/${z}/${x}/${y}.png?`+q,{signal:AbortSignal.timeout(15000)});
 if(!r.ok)return new Response('TomTom Map Display: HTTP '+r.status,{status:r.status>=500?502:r.status});
 if(!r.headers.get('Content-Type')?.includes('image/png'))return new Response('Unerwartete Kartenantwort.',{status:502});
 return new Response(r.body,{headers:{'Content-Type':'image/png','Cache-Control':'private, max-age=86400','X-Content-Type-Options':'nosniff'}});
 }catch{return new Response('TomTom-Detailkarte derzeit nicht erreichbar.',{status:502});}}
