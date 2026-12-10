import {env} from 'cloudflare:workers';
import {appUser,sameOrigin} from '@/lib/auth';
import {nightMapTile} from '@/lib/world-map-tiles';
export async function POST(request:Request){if(!sameOrigin(request)||!request.headers.get('content-type')?.includes('application/json'))return new Response('Forbidden',{status:403});const u=await appUser();let user=u?.userId;if(!user){const rows=await env.DB!.prepare('SELECT user_id FROM integration_secrets LIMIT 2').all<{user_id:string}>();if(rows.results.length!==1)return Response.json({ok:false,error:'Kein eindeutiger privater TomTom-Zugang verfügbar.'},{status:409});user=rows.results[0].user_id;}
 const r=await nightMapTile(user,12,2126,1374);if(!r.ok)return Response.json({ok:false,http:r.status,error:await r.text()});const b=new Uint8Array(await r.arrayBuffer());return Response.json({ok:true,source:'TomTom · hybrid/night',bytes:b.length,png:b[0]===137&&b[1]===80&&b[2]===78},{headers:{'Cache-Control':'no-store'}});}
