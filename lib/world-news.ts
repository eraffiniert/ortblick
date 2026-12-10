import {XMLParser} from 'fast-xml-parser';
import {cached} from './cache';
import {officialText} from './world-free';
import {countries} from './world-model';
import {getAdministrativeRegions} from './world-regions';
import index from './world-region-index.json';
import {normaliseNews,normalisePressRss,newsQuery,selectHeadlines,germanPressRegion,regionSearchAliases,pressGeography} from './world-news-model';
import type {NewsCandidate,NewsScope,NewsRegion} from './world-news-model';
import {pressFeeds} from './world-press-catalogue';
import {progressiveResults} from './news-progress';
import {worldSecret} from './world-secrets';
import {guardianSearch} from './guardian-news';
import {guardianBudget} from './guardian-budget';
const parser=new XMLParser({ignoreAttributes:false,parseTagValue:false,processEntities:true,htmlEntities:true});
export class NewsScopeError extends Error{status:number;constructor(message:string,status=400){super(message);this.status=status;}}
export async function resolveNewsScope(iso:string|null,regionId:string|null):Promise<NewsScope>{
 if(!iso){if(regionId)throw new NewsScopeError('Eine Region benötigt ein ausgewähltes Land.');return {key:'world',label:'Welt'};}
 const country=countries.find(c=>c.iso===iso);if(!country)throw new NewsScopeError('Ungültiges Land.');
 let region:NewsRegion|undefined;
 if(regionId){if(!/^[a-zA-Z0-9_-]{1,100}$/.test(regionId))throw new NewsScopeError('Ungültige Region.');let row=index.find(r=>r.country===iso&&r.id===regionId);
  if(!row){if(index.some(r=>r.id===regionId))throw new NewsScopeError('Die Region gehört nicht zum ausgewählten Land.');const catalog=await getAdministrativeRegions(iso);const f=catalog?.data?.features?.find((f:any)=>String(f.id)===regionId);if(!catalog?.data)throw new NewsScopeError('Regionskatalog derzeit nicht verfügbar.',503);if(!f)throw new NewsScopeError('Region nicht im Länder-Katalog gefunden.');row={country:iso,id:regionId,name:f.properties.name};}
  region={...row,aliases:regionSearchAliases(iso,row.name)};
 }
 return {country,region,key:country.iso+(region?':'+region.id:''),label:region?region.name+' · '+country.name:country.name};
}
export type NewsUpdate=ReturnType<typeof composeNews>;
type NewsResult={data:NewsCandidate[]|null;status:string;fetchedAt:number|null;refreshing?:boolean;error?:string};
type NewsSpec={id:string;name:string;publisher:string;language?:string;load:()=>Promise<NewsResult>;country?:string;region?:string};
function composeNews(scope:NewsScope,specs:NewsSpec[],slots:(NewsResult|undefined)[],loading:boolean){
 const candidates=slots.flatMap((r,i)=>(r?.data||[]).map(item=>({...item,publisher:specs[i].id==='gdelt-doc'?item.source:specs[i].publisher,language:specs[i].language||item.language})));
 const sources=specs.map((s,i)=>({id:s.id,name:s.name,publisher:s.publisher,language:s.language,status:slots[i]?.status||'loading',fetchedAt:slots[i]?.fetchedAt??null,refreshing:!slots[i]||!!slots[i]?.refreshing,count:slots[i]?.data?.length||0,error:slots[i]?.error}));
 const data=selectHeadlines(candidates,scope),active=sources.filter(s=>s.status!=='unconfigured'),available=active.filter(s=>s.status==='ok'),stale=active.some(s=>s.status==='stale');
 return {scope:scope.key,label:scope.label,data,loading,status:available.length?(available.length===active.length?'ok':'partial'):stale?'stale':loading?'loading':'error',refreshing:loading||sources.some(s=>s.status!=='unconfigured'&&s.refreshing),fetchedAt:available.length?Math.min(...available.map(s=>s.fetchedAt||Date.now())):null,sources,note:'Originale Presse-Schlagzeilen auf Englisch, Deutsch und ergänzenden Originalsprachen zu Sicherheit, Politik und erheblichen Wirtschaftsthemen. Internationale Verlage und passende Länder-/Regionsfeeds werden gemeinsam ausgewählt. Welt: bis 48 Stunden, Länder und Regionen: bis 7 Tage. Orts- und Themenbezug werden geprüft. Kein vollständiger Nachrichtenkatalog. Fehlende regionale Treffer werden nicht mit landesweiten Meldungen gefüllt.'};
}
export async function getHeadlines(scope:NewsScope,options:{user?:string;onUpdate?:(value:NewsUpdate)=>void}={}){
 const specs:NewsSpec[]=pressFeeds(scope).map(f=>({...f,load:()=>cached<NewsCandidate[]>('world:press:v3:'+f.id,600000,f.name,f.url,async()=>{
  const d=parser.parse(await officialText(f.url,6500));
  if(f.id.startsWith('guardian-country-')||f.id.startsWith('guardian-region-')){const actual=String(d?.rss?.channel?.link||'').replace(/\/$/,''),expected=f.url.replace(/\/rss$/,'');if(actual!==expected)throw Error('Der Themenfeed bestätigt den geografischen Bezug nicht.');}
  return pressGeography(normalisePressRss(d,f.name),f);
 })}));
 const params=new URLSearchParams({query:newsQuery(scope.country,scope.region,' ',scope.election?.date.slice(0,4)),mode:'artlist',format:'json',maxrecords:'75',timespan:scope.country?'7d':'48h',sort:'hybridrel'});
 specs.push({id:'gdelt-doc',name:'GDELT DOC',publisher:'GDELT',load:()=>cached<NewsCandidate[]>('world:press:gdelt:v5:'+scope.key,900000,'GDELT DOC','https://www.gdeltproject.org',async()=>normaliseNews(JSON.parse(await officialText('https://api.gdeltproject.org/api/v2/doc/doc?'+params,4500))))});
 if(options.user)specs.push({id:'guardian-api',name:'The Guardian · Suche',publisher:'The Guardian',language:'en',load:async()=>{
  try{const secret=await worldSecret(options.user!,'guardian');if(!secret)return {data:null,status:'unconfigured',fetchedAt:null};return cached<NewsCandidate[]>('world:press:guardian:v3:'+options.user+':'+secret.__revision+':'+scope.key,900000,'The Guardian · Suche','https://open-platform.theguardian.com',async()=>{await guardianBudget(options.user!);return guardianSearch(secret.key,scope);});}
  catch{return {data:null,status:'error',fetchedAt:null,error:'Guardian-Suchzugang derzeit nicht verfügbar.'};}
 }});
 return progressiveResults(specs.map(s=>async()=>{try{return await s.load();}catch{return {data:null,status:'error',fetchedAt:null,error:'Nachrichtenquelle derzeit nicht erreichbar.'};}}),(slots,loading)=>composeNews(scope,specs,slots,loading),options.onUpdate);
}
