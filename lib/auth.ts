import { getChatGPTUser } from '@/app/chatgpt-auth';
export async function appUser() { const user=await getChatGPTUser(); if(user)return user; if(import.meta.env.DEV)return {userId:'local-preview',email:'preview@local.test',displayName:'Vorschau',fullName:null};return null; }
export function sameOrigin(request:Request) { const origin=request.headers.get('origin'); return !origin||origin===new URL(request.url).origin; }
