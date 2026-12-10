import {appUser} from '@/lib/auth';
import {weatherImagery} from '@/lib/weather-imagery';
export async function GET(request:Request){if(!await appUser())return new Response('Unauthorized',{status:401});return Response.json(await weatherImagery(new URL(request.url).searchParams.get('kind')==='radar'?'radar':new URL(request.url).searchParams.get('kind')==='infrared'?'infrared':'all'),{headers:{'Cache-Control':'private, no-store'}});}
