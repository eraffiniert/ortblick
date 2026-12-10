import {env} from 'cloudflare:workers';
import {appUser,sameOrigin} from '@/lib/auth';
import {worldSecret} from '@/lib/world-secrets';
import {cameraData} from '@/lib/world-cameras';
// Non-secret diagnostics for this owner-private Site. The service boundary is
// supplied by Sites; no visitor identity is synthesized for API testing.
export async function POST(request:Request){
 if(!sameOrigin(request)||!request.headers.get('content-type')?.includes('application/json'))return new Response('Forbidden',{status:403});
 const u=await appUser();let user=u?.userId;
 if(!user){const rows=await env.DB!.prepare("SELECT user_id FROM world_integration_secrets WHERE provider='windy' LIMIT 2").all<{user_id:string}>();if(rows.results.length!==1)return Response.json({ok:false,error:'Kein eindeutiger privater Windy-Zugang verfügbar.'},{status:409});user=rows.results[0].user_id;}
 try{const secret=await worldSecret(user,'windy');const start=Date.now(),d=await cameraData([6.85,50.85,7.12,51.06],secret);return Response.json({ok:d.sources.some(s=>s.id==='windy'&&s.status==='ok'),cameras:d.features.length,previews:d.features.filter(f=>!!f.properties.image).length,sources:d.sources,ms:Date.now()-start,checkedAt:Date.now()},{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({ok:false,error:'Kamera-Abruf fehlgeschlagen.',checkedAt:Date.now()},{headers:{'Cache-Control':'no-store'}});}
}
