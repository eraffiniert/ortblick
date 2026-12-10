import {appUser} from '@/lib/auth';
import {profileFacts,parliamentProfile} from '@/lib/world-profile';
import {resolveNewsScope} from '@/lib/world-news';
export async function GET(request:Request){if(!await appUser())return new Response('Unauthorized',{status:401});const q=new URL(request.url).searchParams;try{const scope=await resolveNewsScope(q.get('country'),q.get('region'));if(!scope.country?.iso)return new Response('Country required',{status:400});return Response.json(q.get('part')==='parliament'?await parliamentProfile(scope.country.iso):await profileFacts(scope.country.iso,scope.region),{headers:{'Cache-Control':'private, no-store'}});}catch{return Response.json({error:'Kurzprofil derzeit nicht verfügbar.'},{status:502});}}
