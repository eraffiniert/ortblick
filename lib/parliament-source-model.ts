import {parseHTML} from 'linkedom';
import {XMLParser} from 'fast-xml-parser';
import type {ElectionResult} from './election-model.ts';
const text=(n:any)=>String(n?.textContent||'').replace(/\s+/g,' ').trim();
const usParties:Record<string,{name:string;color:string}>={R:{name:'Republican Party',color:'#E9141D'},D:{name:'Democratic Party',color:'#00AEF3'},I:{name:'Independent',color:'#8B949E'}};
export function parseSenateMembers(xml:string){
 if(xml.length>2000000||/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('Senatsdaten nicht lesbar.');
 const d=new XMLParser({ignoreAttributes:true}).parse(xml),root=d.contact_information,rows=Array.isArray(root?.member)?root.member:[];if(rows.length<90||rows.length>100)throw Error('Keine vollständige Mitgliederliste des US-Senats.');
 const seen=new Set<string>(),count=new Map<string,number>();for(const r of rows){const id=String(r.bioguide_id||''),party=String(r.party||'');if(!id||seen.has(id)||!usParties[party])throw Error('Senatsliste enthält unklare Zuordnungen.');seen.add(id);count.set(party,(count.get(party)||0)+1);}
 return {results:[...count].map(([party,seats])=>({...usParties[party],party,seats})).sort((a,b)=>b.seats-a.seats),asOf:undefined as string|undefined};
}
export function parseSenateFacts(html:string){
 const {document}=parseHTML(html);for(const n of document.querySelectorAll('script,style,nav,footer'))n.remove();const body=text(document.body||document),section=body.split('Senate Party Lineup').at(-1)?.split('Class II')[0]||'';
 const matches=[...section.matchAll(/\b(Democrat|Independent|Republican)\s*:\s*(\d+)\b/g)],counts=new Map(matches.map(m=>[m[1],Number(m[2])]));if(counts.size!==3)throw Error('Parteiverteilung des US-Senats nicht lesbar.');const sum=[...counts.values()].reduce((n,v)=>n+v,0);if(sum<90||sum>100)throw Error('Parteiverteilung des US-Senats unplausibel.');
 const date=section.match(/As of\s+([A-Za-z]+\s+\d{1,2},\s+\d{4})/i),parsed=date?Date.parse(date[1]+' 12:00:00 GMT'):NaN;
 return {results:[['R','Republican'],['D','Democrat'],['I','Independent']].map(([party,key])=>({...usParties[party],party,seats:counts.get(key)!})),asOf:Number.isFinite(parsed)?new Date(parsed).toISOString().slice(0,10):undefined};
}
// Conventional group colours, never a generated palette presented as party identity.
const frenchColours:Record<string,string>={ump:'#0066CC',uc:'#00A2D6',soc:'#E75480',crc:'#DD0000',rdse:'#F6B73C',lrem:'#FFCC00',gest:'#77B255',rtli:'#50A1BD',unt:'#0D378A',ni:'#8B949E'};
export function parseFrenchSenate(html:string){
 if(html.length>2000000)throw Error('Senatsdokument zu groß.');const {document}=parseHTML(html);const table=[...document.querySelectorAll('table')].find(t=>/Nom du groupe/.test(text(t))&&/Nombre de membres/.test(text(t)));if(!table)throw Error('Französische Senatsgruppen nicht lesbar.');
 const results:ElectionResult[]=[];const seen=new Set<string>();for(const tr of table.querySelectorAll('tbody tr')){const cells=[...tr.children],a=cells[0]?.querySelector('a'),name=text(a),code=a?.getAttribute('href')?.match(/(?:^|\/)([a-z]+)\.html/)?.[1],count=text(cells[1]),total=count.match(/Total\s*:\s*(\d+)/)?.[1]||count.match(/Membres\s*:\s*(\d+)/)?.[1];if(!name||!code||!total||seen.has(code))throw Error('Senatsgruppen nicht eindeutig.');seen.add(code);results.push({name,party:code,seats:Number(total),color:frenchColours[code]||'#8B949E'});}
 const sum=results.reduce((n,r)=>n+r.seats!,0);if(results.length<2||sum<300||sum>348)throw Error('Französische Senatsgruppen unvollständig oder unplausibel.');const date=text(document.body||document).match(/mise à jour le\s+(\d{1,2})\s+([\p{L}]+)\s+(\d{4})/iu),months=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];const month=date?months.indexOf(date[2].toLowerCase()):-1;
 return {results:results.sort((a,b)=>b.seats!-a.seats!),asOf:date&&month>=0?`${date[3]}-${String(month+1).padStart(2,'0')}-${date[1].padStart(2,'0')}`:undefined};
}
export function parseUsSenateWikipedia(html:string){
 if(html.length>6000000)throw Error('Kammerdokument zu groß.');const {document}=parseHTML(html);const row=[...document.querySelectorAll('table.infobox tr')].find(tr=>/^Political groups$/i.test(text(tr.querySelector('th'))));if(!row)throw Error('Keine eindeutig zugeordnete Senatszusammensetzung.');
 const results:ElectionResult[]=[];const seen=new Set<string>();for(const li of row.querySelectorAll('li')){const clone:any=li.cloneNode(true);for(const el of clone.querySelectorAll('sup,script,style'))el.remove();const match=text(clone).match(/^(Republican|Democratic|Independent)\s*\((\d+)\)$/);if(!match)continue;const party=match[1]==='Republican'?'R':match[1]==='Democratic'?'D':'I';if(seen.has(party))throw Error('Mehrdeutige Senatszusammensetzung.');seen.add(party);results.push({...usParties[party],party,seats:Number(match[2])});}
 const sum=results.reduce((n,r)=>n+r.seats!,0);if(!seen.has('R')||!seen.has('D')||sum<90||sum>100)throw Error('Senatszusammensetzung unvollständig oder unplausibel.');return {results:results.sort((a,b)=>b.seats!-a.seats!)};
}
