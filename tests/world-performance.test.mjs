import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
import {withBackgroundWork,canDeferWork} from '../lib/background-work.ts';
import {spatialSample,overviewPaint,liveHitLayers,liveKinds,liveOverviewLayer} from '../lib/world-render-model.ts';

test('overview preserves geographically separated observations instead of just the first region',()=>{
 const rows=Array.from({length:100},(_,i)=>({latitude:'50',longitude:'7',id:i}));rows.push({latitude:'-34',longitude:'151',id:100});
 const sample=spatialSample(rows,10);assert.equal(sample.length,10);assert(sample.some(x=>x.id===100));assert(sample.every(x=>rows.includes(x)));
 for(const kind of liveKinds)assert(liveHitLayers.includes(liveOverviewLayer(kind)));
 assert.equal(overviewPaint('#ff6656')['circle-radius'][4],1.1);
});

test('expired cache returns immediately with original age, schedules a single refresh and keeps nested loads blocking',async()=>{
 let stored={payload:JSON.stringify({value:'old'}),fetched_at:1000,expires_at:2000},writes=0;
 globalThis.__cacheTestEnv={DB:{prepare(){return {bind(){return this},async first(){return stored},async run(){writes++;return {}}}}}};
 const source=await readFile(new URL('../lib/cache.ts',import.meta.url),'utf8');
 const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
 .replace("import { env } from 'cloudflare:workers';",'const env=globalThis.__cacheTestEnv;')
 .replaceAll("'./background-work'",JSON.stringify(new URL('../lib/background-work.ts',import.meta.url).href))
 .replaceAll("'./freshness'",JSON.stringify(new URL('../lib/freshness.ts',import.meta.url).href));
 const {cached}=await import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'));
 let resolve,loads=0;const work=new Promise(r=>resolve=r),tasks=[];
 const load=async()=>{loads++;assert.equal(canDeferWork(),false);await work;return {value:'new'}};
 const read=()=>cached('private-user-A',60000,'Example','https://example.org',load);
 const first=await withBackgroundWork(p=>tasks.push(p),read);
 assert.equal(first.status,'stale');assert.equal(first.refreshing,true);assert.equal(first.fetchedAt,1000);assert.equal(first.data.value,'old');
 const second=await withBackgroundWork(p=>tasks.push(p),read);assert.equal(second.refreshing,true);assert.equal(loads,1);assert.equal(writes,0);
 resolve();await Promise.all(tasks);assert.equal(writes,1);
 // Scheduled refresh and short-lived aircraft queries must still await upstream.
 let done=false,release;const waiting=new Promise(r=>release=r);
 const pending=cached('blocking-job',15000,'Example','',async()=>{await waiting;return {value:'observed'}}).then(r=>{done=true;return r});
 await new Promise(r=>setImmediate(r));assert.equal(done,false);release();assert.equal((await pending).data.value,'observed');
 delete globalThis.__cacheTestEnv;
});
