import {appUser,sameOrigin} from '@/lib/auth';
import {env} from 'cloudflare:workers';
import {satelliteCatalogue} from '@/lib/orbit-source';
export async function GET(){if(!await appUser())return new Response('Unauthorized',{status:401});return Response.json(await satelliteCatalogue(env.DB!),{headers:{'Cache-Control':'private, no-store'}});}
export async function POST(request:Request){if(!await appUser())return new Response('Unauthorized',{status:401});if(!sameOrigin(request))return new Response('Forbidden',{status:403});await env.DB!.prepare("DELETE FROM runtime_state WHERE key='world:orbits:halt' OR key IN ('world:orbits:attempt:stations','world:orbits:attempt:visual','world:orbits:attempt:active') AND json_extract(payload,'$.halt')=1").run();return GET();}
