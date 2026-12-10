import {appUser} from '@/lib/auth';
import {nightMapTile} from '@/lib/world-map-tiles';
export async function GET(request:Request){const user=await appUser();if(!user)return new Response('Unauthorized',{status:401});const q=new URL(request.url).searchParams,z=Number(q.get('z')),x=Number(q.get('x')),y=Number(q.get('y'));if(![z,x,y].every(Number.isInteger)||z<0||z>19||x<0||y<0||x>=2**z||y>=2**z)return new Response('Invalid tile',{status:400});return nightMapTile(user.userId,z,x,y);}
