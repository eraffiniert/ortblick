import test from 'node:test';
import assert from 'node:assert/strict';
import {guardianSearch} from '../lib/guardian-news.ts';
import {matchesNewsScope,selectHeadlines} from '../lib/world-news-model.ts';
import {newsSnapshot} from '../lib/news-progress.ts';
import {liveClusterOptions,liveDetailZoom,importantEvent} from '../lib/world-render-model.ts';
import {mapAreaFeatures} from '../lib/world-spatial.ts';
import {hoverRows} from '../lib/world-hover.ts';
import {weatherOverview} from '../lib/weather-overview.ts';
const now=Date.parse('2026-10-25T14:00Z'),scope={key:'AUS:vic',label:'Victoria',country:{iso:'AUS',en:'Australia'},region:{id:'vic',name:'Victoria',country:'AUS'}};
test('Guardian does not label an unrelated search result as the requested country or region',async()=>{
 const rows=await guardianSearch('test-key',scope,async url=>{const q=new URL(url).searchParams.get('q');assert(q.includes(') AND "Australia" AND "Victoria"'));return Response.json({response:{status:'ok',results:[{webTitle:'Government election in France',webUrl:'https://www.theguardian.com/world/france',webPublicationDate:'2026-10-25T12:00Z'},{webTitle:'Victoria government security inquiry',webUrl:'https://www.theguardian.com/australia-news/victoria',webPublicationDate:'2026-10-25T12:00Z',tags:[{type:'keyword',webTitle:'Australia'},{type:'keyword',webTitle:'Victoria'}]}]}});});
 assert.equal(matchesNewsScope(rows[0],scope),false);assert.equal(matchesNewsScope(rows[1],scope),true);assert.equal(selectHeadlines(rows,scope,now).length,1);
});
test('a newly balanced regional snapshot replaces a longer older feed, while cross-place responses are rejected',()=>{
 const old={scope:scope.key,data:Array.from({length:6},(_,id)=>({id})),loading:false};
 const fresh={scope:scope.key,data:[{id:'BBC'},{id:'Guardian'}],loading:true};
 assert.equal(newsSnapshot(old,fresh,scope.key),fresh);assert.equal(newsSnapshot(old,{scope:'world',data:[{id:'generic'}]},scope.key),old);assert.equal(newsSnapshot(old,{scope:scope.key,data:[],loading:true},scope.key).data.length,6);assert.equal(newsSnapshot(old,{scope:scope.key,data:[],loading:false},scope.key).data.length,0);
});
test('publisher rotation introduces other publishers before a second Guardian headline and flags only explicit acute headlines',()=>{
 const item=(id,title,publisher)=>({id,title,publisher,source:publisher,url:'https://example.org/'+id,publishedAt:'2026-10-25T12:00Z'});
 const items=Array.from({length:12},(_,i)=>item('g'+i,'Security government report '+i,'The Guardian'));items.push(item('b','Government election report','BBC'),item('a','Deadly attack reported','Al Jazeera'));
 const out=selectHeadlines(items,{key:'world',label:'World'},now);assert.equal(new Set(out.slice(0,3).map(i=>i.publisher)).size,3);assert(out.filter(i=>i.publisher==='The Guardian').length<=3);assert.equal(out.find(i=>i.id==='a').priority,'acute');assert.equal(out.find(i=>i.id==='b').priority,'standard');
});
test('loaded live sources stay independent without clusters',()=>{
 for(const kind of ['fires','ships','infrastructure'])assert.equal(liveClusterOptions(kind).cluster,false);
 assert.equal(liveDetailZoom('ships'),5);assert.equal(liveDetailZoom('infrastructure'),5);
 for(const category of ['conflict','earthquake','volcano','storm'])assert(importantEvent(category));for(const category of ['fire','weather','health','flood'])assert.equal(importantEvent(category),false);
});
const event=(category,title)=>({id:'x',title,category,source:'Official source',url:'https://example.org',level:3,levelText:'Severe',expires:'2026-10-25T18:00Z',precision:'Original warning',geometry:{type:'Polygon',coordinates:[[[0,0],[1,0],[1,1],[0,0]]]},kind:'advisory'});
test('ordinary areas are muted while cyclones keep prominence and the hover explains blue areas and overlapping entries',()=>{
 const flood=mapAreaFeatures([event('flood','Flood warning')])[0],storm=mapAreaFeatures([event('storm','Cyclone')])[0],hurricane=mapAreaFeatures([event('weather','Hurricane warning')])[0];assert(flood.properties.opacity<storm.properties.opacity);assert.equal(hurricane.properties.prominent,true);
 const rows=hoverRows([flood,flood,{properties:{id:'ship',kind:'ships',title:'Vessel',source:'AISStream'}}],now);assert.equal(rows.rows.length,2);assert.match(rows.rows[0].detail,/Hochwasser/);assert.match(rows.rows[0].detail,/Official source/);assert.match(rows.rows[0].detail,/bis /);assert.match(rows.rows[1].detail,/Schiff/);
 const capped=hoverRows(Array.from({length:8},(_,i)=>({properties:{id:i,title:'Item '+i}})));assert.equal(capped.rows.length,4);assert.equal(capped.remaining,4);
});
test('country warning loads publish independently of selection and retain the faster country before slow work finishes',async()=>{
 let release;const gate=new Promise(r=>release=r),seen=[];const pending=weatherOverview(['DEU','FRA','USA'],async iso=>{if(iso==='DEU')await gate;return {events:[{id:iso}]};},(iso,d)=>seen.push(iso));await new Promise(r=>setImmediate(r));assert(seen.includes('FRA'));assert(!seen.includes('DEU'));release();await pending;assert.equal(seen.length,3);
});
