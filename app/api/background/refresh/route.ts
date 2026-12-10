// Owner-private Sites dispatch authorizes service access for this shared updater.
// No browser identity is required, so linked cloud tasks can use supported Site service access.
import {sameOrigin} from '@/lib/auth';import {refreshBackground} from '@/lib/background';
export async function POST(request:Request){if(!sameOrigin(request)||!request.headers.get('content-type')?.includes('application/json'))return new Response('Forbidden',{status:403});try{return Response.json(await refreshBackground(),{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({error:'Hintergrundaktualisierung konnte nicht abgeschlossen werden.'},{status:500});}}
