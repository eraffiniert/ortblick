import {appUser} from '@/lib/auth';
import {getWorld} from '@/lib/world';
export async function GET(request:Request){if(!await appUser())return new Response('Unauthorized',{status:401});try{return Response.json(await getWorld(new URL(request.url).searchParams.get('refresh')==='1'),{headers:{'Cache-Control':'private, no-store'}});}catch{return Response.json({error:'Weltlage konnte nicht geladen werden. Automatische Wiederholung folgt.'},{status:502});}}
