import {env} from 'cloudflare:workers';
const b64=(b:Uint8Array)=>Buffer.from(b).toString('base64url');
async function cipherKey(){const raw=(env as any).INTEGRATION_MASTER_KEY;if(!raw)throw new Error('Sichere Schlüsselablage ist nicht konfiguriert.');return crypto.subtle.importKey('raw',Buffer.from(raw,'base64url'),{name:'AES-GCM'},false,['encrypt','decrypt']);}
export async function encryptSecret(value:string){const iv=crypto.getRandomValues(new Uint8Array(12));const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await cipherKey(),new TextEncoder().encode(value));return JSON.stringify({iv:b64(iv),value:b64(new Uint8Array(data))});}
export async function decryptSecret(encoded:string){const d=JSON.parse(encoded);const p=await crypto.subtle.decrypt({name:'AES-GCM',iv:Buffer.from(d.iv,'base64url')},await cipherKey(),Buffer.from(d.value,'base64url'));return new TextDecoder().decode(p);}
export async function trafficKey(userId:string){const row=await env.DB!.prepare('SELECT payload FROM integration_secrets WHERE user_id=?').bind(userId).first<any>();if(!row)return null;return decryptSecret(row.payload);}
