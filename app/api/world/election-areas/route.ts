import {appUser} from '@/lib/auth';
import {countries} from '@/lib/world-model';
import {electionAreas} from '@/lib/election-areas';
export async function GET(request:Request){if(!await appUser())return new Response('Unauthorized',{status:401});const country=new URL(request.url).searchParams.get('country')||'';if(!countries.some(c=>c.iso===country))return new Response('Invalid country',{status:400});const data=await electionAreas(country);return Response.json(data,{headers:{'Cache-Control':'private, no-store'}});}
