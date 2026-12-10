import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {sma,ema,rsi,indicators,periodReturn,riskStats} from '../lib/finance/indicators.ts';
import {numeric,parseYahooChart,parseMarket,parseSearch,treemap} from '../lib/finance/market-model.ts';
import {parseCompanyFacts,ttm,quarterGrowth} from '../lib/finance/sec-model.ts';
import {alphaFund,alphaStatements,alphaEarnings,finnFundProfile,finnRecommendations} from '../lib/finance/provider-model.ts';
import {defaults,applyPreferenceAction,savePreferenceAction,loadPreferences} from '../lib/finance/preferences.ts';
import {alphaSymbol,providerProblem,hasProviderData} from '../lib/finance/provider-request.ts';
test('provider symbols retain the listing and translate Xetra only for Alpha Vantage',()=>{assert.equal(alphaSymbol('BAYN.DE'),'BAYN.DEX');assert.equal(alphaSymbol('SAP.DE'),'SAP.DEX');assert.equal(alphaSymbol('AAPL'),'AAPL');assert.equal(alphaSymbol('BAYN.F'),'BAYN.F');});
test('empty provider responses never count as working datasets',()=>{assert.equal(hasProviderData('OVERVIEW',{}),false);assert.equal(hasProviderData('stock/recommendation',[]),false);assert.equal(hasProviderData('stock/price-target',{targetMean:0}),false);assert.equal(hasProviderData('INCOME_STATEMENT',{quarterlyReports:[],annualReports:[]}),false);assert.equal(hasProviderData('stock/profile2',{name:'Apple',ticker:'AAPL'}),true);assert.equal(hasProviderData('OVERVIEW',{Symbol:'AAPL'}),true);});
test('provider failures distinguish bad credentials, dataset entitlements and quotas without echoing keys',()=>{assert.match(providerProblem({error:'Invalid API key secret-value'},401),/Zugang abgelehnt/);assert.doesNotMatch(providerProblem({error:'Invalid API key secret-value'},401),/secret-value/);assert.match(providerProblem({Information:'Our standard API rate limit is 25 requests per day. Please subscribe to premium.'}),/Kontingent/);assert.match(providerProblem({error:"You don't have access to this resource."},403),/Anbietertarif/);assert.equal(providerProblem({Name:'Apple'}),undefined);});
const candle=(close,time)=>({time,close,open:close,high:close,low:close,volume:100});
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('moving averages seed only after sufficient observations',()=>{
 assert.deepEqual(sma([1,2,3,4],3),[null,null,2,3]);
 assert.deepEqual(ema([null,1,2,3,4],3),[null,null,null,2,3]);
});
test('Wilder RSI handles rising, falling and flat markets and canonical sample',()=>{
 assert.equal(rsi(Array.from({length:20},(_,i)=>i+1))[14],100);
 assert.equal(rsi(Array.from({length:20},(_,i)=>20-i))[14],0);
 assert.equal(rsi(Array(20).fill(5))[14],50);
 close(rsi([44.34,44.09,44.15,43.61,44.33,44.83,45.10,45.42,45.84,46.08,45.89,46.03,45.61,46.28,46.28])[14],70.46413502109705);
});
test('Bollinger and MACD use all preceding trading history, missing SMA200 stays absent',()=>{
 const rows=indicators(Array.from({length:60},(_,i)=>candle(i+1,i)));
 close(rows[19].middle,10.5);close(rows[19].upper,10.5+2*Math.sqrt(33.25));
 assert.equal(rows[24].macd,null);close(rows[25].macd,7);assert.equal(rows[32].signal,null);close(rows[33].signal,7);
 assert.equal(rows.at(-1).sma200,null);close(rows.at(-1).sma50,35.5);
});
test('period returns select previous trading sessions and reject missing historic basis',()=>{
 const day=86400,now=Date.parse('2026-01-06T18:00Z');
 const rows=[candle(100,Date.parse('2025-12-31T16:00Z')/1000),candle(110,Date.parse('2026-01-05T16:00Z')/1000),candle(121,now/1000)];
 close(periodReturn(rows,'ytd',now),21);close(periodReturn(rows,'1d',now),10);
 assert.equal(periodReturn(rows,'1y',now),undefined);assert.equal(periodReturn([candle(1,now/1000-20*day),candle(2,now/1000)],'1w',now),undefined);
});
test('drawdown follows the preceding peak; insufficient history is not zero risk',()=>{
 assert.equal(riskStats([candle(1,0)]),null);
 const r=riskStats(Array.from({length:35},(_,i)=>candle(i<10?100:i<20?80:90,i*86400)));
 close(r.drawdown,-20);assert.ok(r.volatility>0);
});
test('market parser never converts unknown values or missing returns to zero',()=>{
 for(const v of [null,undefined,'None','',false,{raw:null}])assert.equal(numeric(v),undefined);
 assert.equal(numeric({raw:'12.5'}),12.5);
 const result=parseMarket({finance:{result:[{quotes:[{symbol:'A',longName:'Example',regularMarketPrice:10,marketCap:100},{symbol:'B',longName:'Example',regularMarketPrice:10,marketCap:100},{symbol:'C',regularMarketPrice:10,marketCap:null}]}]}});
 assert.equal(result.length,1);assert.equal(result[0].changePercent,undefined);
});
test('daily quote fallback cannot use the five-year chart anchor as previous close',()=>{
 const r=parseYahooChart({chart:{result:[{meta:{symbol:'A',regularMarketPrice:121,chartPreviousClose:5,currency:'EUR'},timestamp:[1,2,3],indicators:{quote:[{open:[100,110,120],high:[100,110,121],low:[100,110,119],close:[100,110,121],volume:[1,1,1]}]}}]}});
 close(r.quote.changePercent,10);assert.equal(r.quote.previousClose,110);assert.equal(r.quote.currency,'EUR');
});
test('search does not mislabel crypto, currencies or futures as stocks',()=>{
 assert.equal(parseSearch({quotes:[{symbol:'BTC-USD',quoteType:'CRYPTOCURRENCY'},{symbol:'F',quoteType:'FUTURE'},{symbol:'VWCE.DE',quoteType:'ETF'}]}).length,1);
});
test('treemap conserves area and real relative weights, without overlaps or invented missing weights',()=>{
 const tiles=treemap([{id:'a',value:70},{id:'b',value:20},{id:'c',value:10},{id:'missing',value:NaN}],1000,400);
 close(tiles.reduce((s,t)=>s+t.width*t.height,0),400000);close(tiles.find(t=>t.id==='a').width*tiles.find(t=>t.id==='a').height,280000);
 assert.equal(tiles.length,3);for(const a of tiles){assert.ok(a.x>=0&&a.y>=0&&a.x+a.width<=1000.00001&&a.y+a.height<=400.00001);for(const b of tiles)if(a!==b)assert.ok(Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)<1e-8||Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)<1e-8);}
});
const fact=(val,start,end,filed='2026-11-01')=>({val,start,end,filed,form:'10-Q'});
const sec=(facts)=>({entityName:'Test',cik:123,facts:{'us-gaap':facts}});
test('SEC derives quarterly cash flows from same-fiscal-start YTD, but never differences EPS',()=>{
 const q1=fact(100,'2026-01-01','2026-03-31'),half=fact(250,'2026-01-01','2026-06-30');
 const d=parseCompanyFacts(sec({Revenues:{units:{USD:[q1,half]}},NetCashProvidedByUsedInOperatingActivities:{units:{USD:[{...q1,val:40},{...half,val:110}]}},PaymentsToAcquirePropertyPlantAndEquipment:{units:{USD:[{...q1,val:10},{...half,val:30}]}},EarningsPerShareDiluted:{units:{'USD/shares':[{...q1,val:1},{...half,val:3}]}},LongTermDebtCurrent:{units:{USD:[{val:5,end:'2026-06-30',filed:'2026-08-01'}]}}}));
 assert.equal(d.quarters[0].revenue,150);assert.equal(d.quarters[0].freeCash,50);assert.equal(d.quarters[0].derived,true);assert.equal(d.quarters[0].eps,undefined);assert.equal(d.quarters[0].debt,undefined);
});
test('SEC direct quarters take precedence; report currency is taken from the latest real revenue currency',()=>{
 const d=parseCompanyFacts(sec({Revenues:{units:{USD:[fact(1,'2023-01-01','2023-03-31')],EUR:[fact(30,'2026-04-01','2026-06-30'),fact(10,'2026-01-01','2026-03-31')]}}}));
 assert.equal(d.currency,'EUR');assert.equal(d.quarters[0].revenue,30);
 assert.throws(()=>parseCompanyFacts(sec({Revenues:{units:{shares:[]}}})),/Berichtswährung/);
});
test('TTM rejects incomplete or non-consecutive quarters and YoY handles missing/negative baselines',()=>{
 const q=[{end:'2026-09-30',revenue:40},{end:'2026-06-30',revenue:30},{end:'2026-03-31',revenue:20},{end:'2025-12-31',revenue:10}];
 assert.equal(ttm(q,'revenue'),100);assert.equal(ttm(q.slice(0,3),'revenue'),undefined);assert.equal(ttm([q[0],q[2],q[3],{end:'2025-09-30',revenue:1}],'revenue'),undefined);
 assert.equal(quarterGrowth([q[0],{end:'2025-09-30',revenue:20}]),100);assert.equal(quarterGrowth([q[0],{end:'2025-09-30',revenue:-20}]),undefined);
});
test('provider percentages and ETF assets keep their documented scales',()=>{
 const a=alphaFund({net_assets:'100000000',net_expense_ratio:'0.0022',dividend_yield:'0.02',holdings:[{symbol:'A',weight:'0.2'}]});
 close(a.expenseRatio,.22);assert.equal(a.holdings[0].weight,20);assert.equal(a.yield,2);
 const f=finnFundProfile({profile:{aum:318374000000,expenseRatio:.0945,trackingIndex:'S&P 500',navCurrency:'USD'}});
 assert.equal(f.assets,318374000000);assert.equal(f.expenseRatio,.0945);assert.equal(f.index,'S&P 500');
});
test('missing statements and analyst bins remain unknown, latest valid period wins',()=>{
 const q=alphaStatements({quarterlyReports:[{fiscalDateEnding:'2026-06-30',reportedCurrency:'USD',totalRevenue:'None'}]},null,null);
 assert.equal(q[0].revenue,undefined);assert.equal(q[0].freeCash,undefined);
 const r=finnRecommendations([{period:'2026-01-01',buy:3},{period:'2026-02-01',strongBuy:2,buy:3,hold:4,sell:0,strongSell:0}]);assert.equal(r.period,'2026-02-01');assert.equal(r.consensus.hold,4);
 assert.equal(finnRecommendations([{period:'2026-02-01',buy:2}]).consensus,undefined);
 const e=alphaEarnings({quarterlyEarnings:[{fiscalDateEnding:'2026-06-30',reportedEPS:'1.2',estimatedEPS:'None',surprisePercentage:'None'}]});assert.equal(e[0].actual,1.2);assert.equal(e[0].estimate,undefined);
});
test('watchlist actions deduplicate, reorder and reject undeclared settings',()=>{
 const a={symbol:'aapl',name:'Apple',kind:'stock'};let p=applyPreferenceAction(defaults,{action:'add',instrument:a});p=applyPreferenceAction(p,{action:'add',instrument:a});assert.equal(p.watchlist.length,1);
 p=applyPreferenceAction(p,{action:'add',instrument:{symbol:'MSFT',name:'Microsoft',kind:'stock'}});p=applyPreferenceAction(p,{action:'move',symbol:'MSFT',direction:-1});assert.equal(p.watchlist[0].symbol,'MSFT');assert.equal(defaults.watchlist.length,0);
 assert.throws(()=>applyPreferenceAction(p,{action:'settings',patch:{apiKey:'secret'}}));assert.throws(()=>applyPreferenceAction(p,{action:'settings',patch:{selected:'<script>'}}));
});
test('real SQL persistence isolates accounts and preserves simultaneous watchlist additions with CAS',async()=>{
 const sqlite=new DatabaseSync(':memory:');sqlite.exec('CREATE TABLE runtime_state(key TEXT PRIMARY KEY,payload TEXT,updated_at INTEGER)');
 const db={prepare(sql){return {bind(...args){
  const stmt=sqlite.prepare(sql);
  return {async first(){return stmt.get(...args)},async run(){return {meta:{changes:stmt.run(...args).changes}}}};
 }}}};
 await Promise.all(['AAPL','MSFT'].map(symbol=>savePreferenceAction(db,'owner',{action:'add',instrument:{symbol,name:symbol,kind:'stock'}})));
 const owner=await loadPreferences(db,'owner');assert.deepEqual(owner.preferences.watchlist.map(i=>i.symbol).sort(),['AAPL','MSFT']);
 assert.equal((await loadPreferences(db,'other-user')).preferences.watchlist.length,0);
 await savePreferenceAction(db,'owner',{action:'settings',patch:{overlays:['rsi','rsi'],range:'5Y'}});assert.deepEqual((await loadPreferences(db,'owner')).preferences.overlays,['rsi']);assert.equal((await loadPreferences(db,'owner')).preferences.range,'5Y');
 sqlite.close();
});
