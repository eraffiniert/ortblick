import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {electionStatus,electionWindow,ipuElection} from '../lib/election-model.ts';
import {calendarElections,wikidataElections,tseElection} from '../lib/election-sources-model.ts';
import {loadWorldPreferences,saveWorldPreferences} from '../lib/world-preferences-store.ts';
import {worldPreferencePatch} from '../lib/world-preferences-model.ts';
import {newsQuery,selectHeadlines} from '../lib/world-news-model.ts';
const now=Date.parse('2026-10-27T12:00:00Z');
const base={id:'example',country:'BRA',title:'Election',date:'2026-10-27',source:'Test',url:'https://example.org',results:[]};
test('a calendar date never becomes a live count; a stale or finished count is never live',()=>{
 assert.equal(electionStatus(base,now),'today');
 const fresh={...base,liveCapable:true,counting:true,sourceUpdatedAt:'2026-10-27T11:59:00Z',results:[{name:'A',votes:1}]};
 assert.equal(electionStatus(fresh,now),'live');
 assert.equal(electionStatus({...fresh,sourceUpdatedAt:'2026-10-27T11:00:00Z'},now),'results');
 assert.equal(electionStatus({...fresh,complete:true},now),'results');
 assert.equal(electionStatus({...base,date:'2026-01-01',precision:9},now),'upcoming');
 assert.deepEqual(electionWindow(new Date(now)),{from:'2025-01-01',to:'2028-01-01'});
});
test('official TSE maps reporting sections, turnout and votes independently and rejects simulations and wrong regions',()=>{
 const d={f:'o',ele:'6258',t:'2',cdabr:'br',dg:'27/10/2026',hg:'08:59:00',and:'p',tf:'n',s:{pstn:'60.123456'},e:{pcn:'79.1'},carg:[{cd:'1',agr:[{par:[{sg:'PT',cand:[{nmu:'Candidate',vap:'1000',pvapn:'51.2',e:'n'}]}]}]}]};
 const e=tseElection(d,2);assert.equal(e.counted,60.123456);assert.equal(e.turnout,79.1);assert.equal(e.results[0].votes,1000);assert.equal(e.results[0].percent,51.2);assert.equal(electionStatus(e,now),'live');assert.match(e.countedLabel,/Wahlbezirke/);
 assert.throws(()=>tseElection({...d,f:'s'},2));assert.throws(()=>tseElection(d,1));assert.throws(()=>tseElection({...d,cdabr:'sp'},2));
 assert.equal(tseElection({...d,cdabr:'sp'},2,{code:'sp',name:'São Paulo'}).region,'São Paulo');
});
test('IPU seat results remain seat results and turnout is not counting progress',()=>{
 const value=x=>({value:x});const e=ipuElection({id:'DE-LC01-E20250223',attributes:{chamber:value('DE-LC01'),election_date:value({from:'2025-02-23'}),election_title:value({en:'Bundestag'}),number_of_voters:value(80),number_registered_electors:value(100),number_of_seats_at_stake:value(630),seats_per_parties:value([{party:'de-party',total_number_of_seats:0},{party:'de-other',total_number_of_seats:630}])}},[{code:'DE',iso:'DEU'}]);
 assert.equal(e.turnout,80);assert.equal(e.counted,undefined);assert.equal(e.results[0].seats,0);assert.equal(e.results[0].percent,undefined);assert.equal(e.totalSeats,630);assert.equal(electionStatus(e,now),'results');
});
test('calendar parser retains regional scope and skips unconfirmed or invalid dates',()=>{
 const html='<tr class="data-row" data-date="2026-11-28" data-country="AU-Australia" data-region="Victoria" data-election="Assembly &amp; Council"></tr><tr class="data-row" data-date="TBA" data-country="AU-Australia" data-region="Tasmania" data-election="Election"></tr>';
 const rows=calendarElections(html,[{code:'AU',iso:'AUS'}]);assert.equal(rows.length,1);assert.equal(rows[0].region,'Victoria');assert.equal(rows[0].title,'Assembly & Council');assert.equal(rows[0].liveCapable,undefined);
});
test('Wikidata separates national and regional reference points and keeps separate dated rounds',()=>{
 const row={item:{value:'http://www.wikidata.org/entity/Q100'},itemLabel:{value:'Election'},date:{value:'2026-10-01T00:00:00Z'},iso:{value:'DEU'},place:{value:'http://www.wikidata.org/entity/Q183'},placeLabel:{value:'Deutschland'},coord:{value:'Point(10 51)'},precision:{value:'11'}};
 const c=[{iso:'DEU'}],entities={DEU:'Q183'},a=wikidataElections([row,{...row,date:{value:'2026-10-20T00:00:00Z'},place:{value:'http://www.wikidata.org/entity/Q64'},placeLabel:{value:'Berlin'}}],c,entities);
 assert.equal(a[0].region,undefined);assert.equal(a[0].coordinates,undefined);assert.equal(a[1].region,'Berlin');assert.deepEqual(a[1].coordinates,[10,51]);assert.notEqual(a[0].id,a[1].id);
});
test('panel width and election preference persist per account without overwriting other preferences',async()=>{
 const sqlite=new DatabaseSync(':memory:');sqlite.exec('CREATE TABLE runtime_state(key TEXT PRIMARY KEY,payload TEXT,updated_at INTEGER)');const db={prepare(sql){return{args:[],bind(...args){this.args=args;return this;},async first(){return sqlite.prepare(sql).get(...this.args);},async run(){return sqlite.prepare(sql).run(...this.args);}};}};
 try{await saveWorldPreferences(db,'owner',{pointScale:2,detailWidth:512,elections:false});await saveWorldPreferences(db,'owner',{detailWidth:600});const r=await loadWorldPreferences(db,'owner');assert.equal(r.preferences.detailWidth,600);assert.equal(r.preferences.pointScale,2);assert.equal(r.preferences.elections,false);assert.equal((await loadWorldPreferences(db,'other')).preferences.detailWidth,360);assert.throws(()=>worldPreferencePatch({detailWidth:900}));assert.throws(()=>worldPreferencePatch({detailWidth:NaN}));}finally{sqlite.close();}
});
test('election news scopes exclude unrelated headlines and preserve country and region filters',()=>{
 const country={iso:'AUS',en:'Australia'},region={id:'vic',name:'Victoria',country:'AUS'};assert.match(newsQuery(country,region,' AND ','2026'),/2026/);assert.match(newsQuery(country,region,' AND ','2026'),/Victoria/);
 const rows=[{id:'a',title:'Australia Victoria election vote count continues',url:'https://example.org/a',source:'Test',publishedAt:'2026-10-27T10:00:00Z'},{id:'b',title:'Australia Victoria government announces policy',url:'https://example.org/b',source:'Test',publishedAt:'2026-10-27T10:00:00Z'},{id:'c',title:'France election vote count continues',url:'https://example.org/c',source:'Test',publishedAt:'2026-10-27T10:00:00Z'}];
 const out=selectHeadlines(rows,{country,region,key:'AUS:vic:election:one',label:'Election',election:{title:'Victoria election',date:'2026-11-28'}},now);assert.deepEqual(out.map(r=>r.id),['a']);
});
