import {env} from 'cloudflare:workers';
import {appUser,sameOrigin} from '@/lib/auth';
import {telemetry} from '@/lib/world-telemetry';
// Private Site diagnostics reuse the one configured owner's stored credential.
// No user identity header, key value or provider response body is exposed.
export async function POST(request:Request){
 if(!sameOrigin(request)||!request.headers.get('content-type')?.includes('application/json'))return new Response('Forbidden',{status:403});
 let user=(await appUser())?.userId;
 if(!user){const rows=await env.DB!.prepare("SELECT user_id FROM world_integration_secrets WHERE provider='firms' LIMIT 2").all<{user_id:string}>();if(rows.results.length!==1)return Response.json({ok:false,error:'Kein eindeutiger privater FIRMS-Zugang verfügbar.'},{status:409});user=rows.results[0].user_id;}
 const start=Date.now();try{const d:any=await telemetry('fires',user,[-180,-85,180,85]);return Response.json({ok:d.status==='ok',status:d.status,error:d.error||null,points:d.data?.features?.length||0,diagnostics:d.data?.diagnostics||null,fetchedAt:d.fetchedAt,ms:Date.now()-start},{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({ok:false,error:'FIRMS-Prüfung derzeit nicht möglich.'},{status:502});}
}
