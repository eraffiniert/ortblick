import Dashboard from './dashboard';
import { appUser } from '@/lib/auth';
import { requireChatGPTUser } from './chatgpt-auth';
export const dynamic='force-dynamic';
export default async function Page(){const user=await appUser()||await requireChatGPTUser('/');return <Dashboard userName={user.fullName?.split(' ')[0]||''}/>;}
