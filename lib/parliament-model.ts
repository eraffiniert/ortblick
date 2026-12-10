import type {Election,ElectionResult} from './election-model.ts';
export type ParliamentChamber={id:string;country:string;name:string;role:'lower'|'upper'|'single';members?:number;capacity?:number;designation?:string;lastElectionDate?:string;lastElection?:Election;results:ElectionResult[];unit:'Sitze'|'Länderstimmen';basis:'election'|'current'|'states'|'unavailable';source:string;url:string;asOf?:string;note?:string;error?:string};
export function currentIpuField(attributes:any,key:string,today=new Date().toISOString().slice(0,10)){
 const raw=attributes?.[key];const candidates=(Array.isArray(raw)?raw:[raw]).filter(v=>v&&(!v.date_from||v.date_from<=today)&&(!v.date_to||v.date_to>=today));
 return candidates.sort((a,b)=>(a.date_from||'').localeCompare(b.date_from||'' )).at(-1)?.value;
}
export function ipuChamber(row:any,country:string):ParliamentChamber|null{
 const a=row?.attributes||{},id=String(row?.id||'');if(!/^[A-Z]{2}-(LC|UC)\d+$/.test(id)||currentIpuField(a,'is_abolished_chamber')===true)return null;
 const value=(k:string)=>currentIpuField(a,k),text=(v:any)=>typeof v==='string'?v:v?.de||v?.en||v?.fr||'';
 const number=(v:any)=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:undefined;
 const mode=value('designation_mode')?.term;const modes:Record<string,string>={directly_elected:'Direkt gewählt',indirectly_elected:'Indirekt gewählt',appointed:'Ernannte Mitglieder',mixed:'Gemischte Bestellung'};
 return {id,country,name:text(value('chamber_name_local'))||text(value('chamber_name_full'))||text(value('chamber_name'))||id,role:id.includes('-UC')?'upper':'lower',members:number(value('current_members_number')),capacity:number(value('statutory_members_number')),designation:modes[mode]||undefined,lastElectionDate:value('last_election')?.from,results:[],unit:'Sitze',basis:'unavailable',source:'IPU Parline',url:'https://data.ipu.org/parliament/'+id.slice(0,2)+'/'+id+'/',note:currentIpuField(a,'is_suspended_chamber')===true?'Kammer laut Quelle ausgesetzt.':undefined};
}
// Parliamentary chambers exist independently of election records (appointed chambers have no election).
export function assembleChambers(metadata:ParliamentChamber[],elections:Election[]){
 const byId=new Map(metadata.map(c=>[c.id,{...c}]));for(const e of elections){if(!e.chamber)continue;let c=byId.get(e.chamber);if(!c){c={id:e.chamber,country:e.country,name:e.chamber,role:e.chamber.includes('-UC')?'upper':'lower',results:[],unit:'Sitze',basis:'unavailable',source:e.source,url:e.url};byId.set(c.id,c);}if(!c.lastElection||e.date>c.lastElection.date)c.lastElection=e;}
 const out=[...byId.values()];for(const c of out){const e=c.lastElection;if(e&&(!c.lastElectionDate||e.date.slice(0,10)>=c.lastElectionDate.slice(0,10))){c.lastElectionDate=e.date;c.results=e.results;c.basis=e.results.some(r=>r.seats!==undefined)?'election':'unavailable';c.source=e.source;c.url=e.url;c.capacity=c.capacity||e.totalSeats;c.note=c.note||(e.totalSeats&&c.capacity&&e.totalSeats<c.capacity?'Ergebnis einer Teilerneuerung. Übrige, nicht zugeordnete Sitze bleiben grau. Keine heutige Fraktionszählung.':'Sitzverteilung nach dieser Wahl, keine heutige Fraktionszählung.');}if(out.length===1)c.role='single';}
 return out.sort((a,b)=>({single:0,lower:0,upper:1}[a.role]-{single:0,lower:0,upper:1}[b.role])||a.id.localeCompare(b.id));
}

const bundesratUrl='https://www.bundesrat.de/DE/bundesrat/verteilung/verteilung-node.html';
// Bundesrat allocation reference, 09.09.2026. Votes belong to Länder, not to parties.
const stateVotes:[string,number][]=[['Baden-Württemberg',6],['Bayern',6],['Berlin',4],['Brandenburg',4],['Bremen',3],['Hamburg',3],['Hessen',5],['Mecklenburg-Vorpommern',3],['Niedersachsen',6],['Nordrhein-Westfalen',6],['Rheinland-Pfalz',4],['Saarland',3],['Sachsen',4],['Sachsen-Anhalt',4],['Schleswig-Holstein',4],['Thüringen',4]];
export function bundesratChamber(chamber:ParliamentChamber):ParliamentChamber{
 const expected=stateVotes.reduce((n,[,v])=>n+v,0);if(chamber.capacity&&chamber.capacity!==expected)return {...chamber,error:'Die Stimmenreferenz stimmt nicht mit der Kammergröße überein.',results:[]};
 return {...chamber,name:'Bundesrat',basis:'states',unit:'Länderstimmen',source:'Bundesrat',url:bundesratUrl,asOf:'2026-09-09',results:stateVotes.map(([name,seats],i)=>({name,seats,color:['#719E89','#97B2A2','#547C6D','#B7C8B9'][i%4]})),capacity:expected,designation:'Vertretung der 16 Landesregierungen',lastElection:undefined,lastElectionDate:undefined,note:'Keine eigene Bundesratswahl und keine Parteifraktionen. Jedes Land gibt seine Stimmen einheitlich ab. Der Balken zeigt die Stimmen je Land, keine Parteimehrheit. Länderzuordnung: Referenzstand 09.09.2026.'};
}
