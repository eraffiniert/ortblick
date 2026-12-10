import {connectAis} from './ais-client';
export {sampleAis} from './ais-client';
import {env} from 'cloudflare:workers';
import {worldSecret} from './world-secrets';
import {parseViewport} from './world-provider-model';
import {aisFeature} from './ais-model';
import type {AisBox} from './ais-model';

// HTTP event stream avoids depending on a second WebSocket upgrade through the
// hosting gateway. Only the server opens the authenticated AIS provider socket.
export async function shipSocket(request:Request,ctx:ExecutionContext){
 const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)return new Response('Forbidden',{status:403});
 const user=request.headers.get('oai-authenticated-user-id');if(!user)return new Response('Unauthorized',{status:401});
 let box;try{box=parseViewport(new URL(request.url).searchParams.get('bbox'));}catch{return new Response('Invalid viewport',{status:400});}
 return aisEventResponse(user,box,request,ctx);
}
export async function aisEventResponse(user:string,box:AisBox,request:Request,ctx:ExecutionContext,diagnostic=false){
 const secret=await worldSecret(user,'aisstream');if(!secret)return Response.json({error:'AISStream ist nicht konfiguriert.'},{status:409});
 const lease='ais-stream:'+user,token=crypto.randomUUID(),now=Date.now();
 const claim=await env.DB!.prepare('INSERT INTO runtime_state (key,payload,updated_at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET payload=excluded.payload,updated_at=excluded.updated_at WHERE updated_at < ?').bind(lease,token,now,now-60000).run();
 if(!claim.meta.changes)return new Response('Eine Schiffsverbindung ist bereits aktiv. Anderen OrtBlick-Tab schließen oder kurz warten.',{status:409});
 let upstream:any,finished=false,confirmed=false,lastSave=0,lastMessage=now;
 let interval:ReturnType<typeof setInterval>,deadline:ReturnType<typeof setTimeout>,ack:ReturnType<typeof setTimeout>;
 let controller:ReadableStreamDefaultController<Uint8Array>,frames=0;
 const changed=new Set<string>();
 const vessels=new Map<string,any>(),encoder=new TextEncoder();
 const release=()=>env.DB!.prepare('DELETE FROM runtime_state WHERE key=? AND payload=?').bind(lease,token).run();
 const send=(d:any)=>{if(!finished)try{controller.enqueue(encoder.encode('data: '+JSON.stringify(diagnostic&&d.type==='positions'?{type:'positions',positions:d.features.length,connected:d.connected,receivedAt:d.receivedAt,frames,changed:changed.size}:d)+'\n\n'));}catch{stop();}};
 const stop=()=>{if(finished)return;finished=true;clearInterval(interval);clearTimeout(deadline);clearTimeout(ack);try{upstream?.close(1000,'client closed');}catch{}try{controller.close();}catch{}ctx.waitUntil(release());};
 const stream=new ReadableStream<Uint8Array>({start(c){controller=c;},cancel(){stop();}});
 request.signal.addEventListener('abort',stop,{once:true});
 const work=async()=>{
  try{
   const old=await env.DB!.prepare('SELECT payload FROM source_cache WHERE key=?').bind('world:ships:'+user).first<any>();
   if(old)try{for(const f of JSON.parse(old.payload).features||[])if(now-Date.parse(f.properties.receivedAt)<900000)vessels.set(f.id,f);}catch{}
   if(finished)return;
   send({type:'status',status:'connecting',note:'AIS-Abonnement wird aufgebaut. Letzte Positionen behalten ihren Empfangszeitpunkt.'});
   if(vessels.size)send({type:'positions',features:[...vessels.values()],receivedAt:now,connected:false});
   ack=setTimeout(()=>{if(!confirmed){send({type:'error',error:'AIS-Abonnement nach 25 Sekunden ohne Bestätigung. Anbieterzugang oder Verbindung prüfen.'});stop();}},25000);
   upstream=await connectAis(secret.key,box,d=>{
    if(finished)return;lastMessage=Date.now();frames++;
    if(d.error||d.Error){send({type:'error',error:'AIS-Anbieter lehnt das Abonnement ab. API-Key und Verbindungslimit prüfen.'});stop();return;}
    const f=aisFeature(d);
    if(d.MessageType==='SubscriptionConfirmation'||f){if(!confirmed){confirmed=true;clearTimeout(ack);send({type:'status',status:'connected',note:'AIS-Empfang aktiv. Fortlaufende Positionsmeldungen; Empfangslücken sind möglich.'});}}
    if(f){const previous=vessels.get(f.id);if(previous&&(previous.geometry.coordinates[0]!==f.geometry.coordinates[0]||previous.geometry.coordinates[1]!==f.geometry.coordinates[1]))changed.add(f.id);vessels.set(f.id,f);if(vessels.size>6000)vessels.delete(vessels.keys().next().value!);}
   },code=>{if(!finished){send({type:'error',error:'AIS-Verbindung beendet (WebSocket '+code+'). Automatischer Neuversuch folgt.'});stop();}});
   if(finished){try{upstream.close();}catch{}return;}
   interval=setInterval(()=>{
    const t=Date.now();for(const [id,f]of vessels)if(t-Date.parse(f.properties.receivedAt)>900000)vessels.delete(id);
    if(confirmed)send({type:'positions',features:[...vessels.values()],receivedAt:t,connected:true,lastMessageAt:lastMessage});
    else send({type:'heartbeat'});
    if(t-lastSave>20000){lastSave=t;ctx.waitUntil(Promise.all([
     env.DB!.prepare('UPDATE runtime_state SET updated_at=? WHERE key=? AND payload=?').bind(t,lease,token).run(),
     env.DB!.prepare('INSERT INTO source_cache (key,payload,fetched_at,expires_at) VALUES (?,?,?,?) ON CONFLICT(key) DO UPDATE SET payload=excluded.payload,fetched_at=excluded.fetched_at,expires_at=excluded.expires_at').bind('world:ships:'+user,JSON.stringify({features:[...vessels.values()]}),t,t+900000).run()
    ]));}
   },2500);
   deadline=setTimeout(()=>{send({type:'status',status:'reconnect',note:'AIS-Verbindung wird erneuert.'});stop();},240000);
  }catch{send({type:'error',error:'Verbindung zum AIS-Anbieter fehlgeschlagen. Automatischer Neuversuch folgt.'});stop();}
 };
 ctx.waitUntil(work());
 return new Response(stream,{headers:{'Content-Type':'text/event-stream','Cache-Control':'private, no-cache, no-transform','X-Accel-Buffering':'no'}});
}

export async function shipStreamDiagnostics(request:Request,ctx:ExecutionContext){
 const origin=request.headers.get('origin');if(request.method!=='POST'||origin&&origin!==new URL(request.url).origin||!request.headers.get('content-type')?.includes('application/json'))return new Response('Forbidden',{status:403});
 const rows=await env.DB!.prepare("SELECT user_id FROM world_integration_secrets WHERE provider='aisstream' LIMIT 2").all<{user_id:string}>();
 if(rows.results.length!==1)return Response.json({ok:false,error:'Kein eindeutiger privater AIS-Zugang.'},{status:409});
 return aisEventResponse(rows.results[0].user_id,[3.5,50.9,5.2,52.1],request,ctx,true);
}
