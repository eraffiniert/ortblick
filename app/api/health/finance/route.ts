import {sameOrigin,appUser} from '@/lib/auth';
import {env} from 'cloudflare:workers';
import {financeSecretStatus} from '@/lib/finance/secrets';
import {financePrices,secFundamentals,financeMarket,financeProviderDiagnostic} from '@/lib/finance/data';
// Private Sites dispatch authenticates the owner/service. The default check uses
// shared public data. Explicit provider maintenance returns sanitized status only.
export async function POST(request:Request){
 if(!sameOrigin(request)||!request.headers.get('content-type')?.includes('application/json'))return new Response('Forbidden',{status:403});
 const body:any=await request.json().catch(()=>({}));
 if(body.part==='providers'){
  const visitor=await appUser();let user=visitor?.userId;
  // Explicitly scoped maintenance check on the verified owner-private Site.
  // Resolve an existing unique integration owner, never a spoofed visitor header.
  if(!user){const owners=await env.DB!.prepare('SELECT DISTINCT user_id FROM finance_secrets LIMIT 2').all<{user_id:string}>();if(owners.results.length!==1)return Response.json({error:'Kein eindeutiger privater Finanzzugang. Bitte angemeldet prüfen.'},{status:409});user=owners.results[0].user_id;}
  const now=Date.now(),lock=await env.DB!.prepare("INSERT INTO runtime_state(key,payload,updated_at) VALUES(?,'{}',?) ON CONFLICT(key) DO UPDATE SET updated_at=excluded.updated_at WHERE updated_at < ?").bind('finance:provider-check:'+user,now,now-120000).run();if(!lock.meta.changes)return Response.json({error:'Verbindungsprüfung wurde gerade ausgeführt. Bitte kurz warten.'},{status:429});
  const configured=await financeSecretStatus(user);
  return Response.json({...await financeProviderDiagnostic(user),providers:configured.providers.map(p=>({provider:p.id,configured:p.configured})),secureStorage:configured.secureStorage},{headers:{'Cache-Control':'private, no-store'}});
 }
 const [stock,etf,sec,market]=await Promise.all([financePrices('AAPL'),financePrices('VWCE.DE'),secFundamentals('AAPL'),financeMarket()]);
 return Response.json({checkedAt:new Date().toISOString(),prices:[stock,etf].map(r=>({source:r.source,status:r.status,error:r.error,symbol:r.data?.quote.symbol,currency:r.data?.quote.currency,kind:r.data?.quote.kind,asOf:r.data?.quote.asOf,candles:r.data?.candles.length})),reports:{status:sec.status,error:sec.error,currency:sec.data?.currency,quarters:sec.data?.quarters.length,latest:sec.data?.quarters[0]?.end},market:{status:market.source.status,error:market.source.error,companies:market.rows.length,withSectors:market.rows.filter(r=>r.sector!=='Weitere Branchen').length,breadth:market.breadth}},{headers:{'Cache-Control':'no-store'}});
}
