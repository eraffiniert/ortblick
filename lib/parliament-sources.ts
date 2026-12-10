import {cached,json} from './cache';
import {officialText} from './world-free';
import {parseSenateMembers,parseSenateFacts,parseFrenchSenate,parseUsSenateWikipedia} from './parliament-source-model';
import type {ElectionResult} from './election-model';
import {bundesratChamber,type ParliamentChamber} from './parliament-model';
type Composition={results:ElectionResult[];url:string;asOf?:string;source?:string;note?:string};
async function usComposition():Promise<Composition>{try{return {...parseSenateMembers(await officialText('https://www.senate.gov/general/contact_information/senators_cfm.xml',8000)),url:'https://www.senate.gov/general/contact_information/senators_cfm.xml'};}catch{}try{return {...parseSenateFacts(await officialText('https://www.dailypress.senate.gov/on-the-floor/senate-facts/',10000)),url:'https://www.dailypress.senate.gov/on-the-floor/senate-facts/'};}catch{}const page=await json('https://en.wikipedia.org/w/api.php?'+new URLSearchParams({action:'parse',page:'United States Senate',prop:'text|revid',formatversion:'2',format:'json'}),12000);if(typeof page.parse?.text!=='string')throw Error('Kammerverzeichnis nicht abrufbar.');return {...parseUsSenateWikipedia(page.parse.text),url:'https://en.wikipedia.org/w/index.php?title=United_States_Senate&oldid='+page.parse.revid,source:'Wikipedia · US-Senat (CC BY-SA)',note:'Ergänzende, gemeinschaftlich gepflegte Kammerübersicht, da das amtliche Verzeichnis nicht erreichbar war. Keine heutige amtliche Bestätigung. Die verwendete Artikelversion ist verlinkt.'};}

export async function enrichChamber(chamber:ParliamentChamber):Promise<ParliamentChamber>{
 if(chamber.id==='DE-UC01')return bundesratChamber(chamber);
 const config=chamber.id==='US-UC01'?{source:'U.S. Senate',url:'https://www.senate.gov/senators/',load:usComposition}:chamber.id==='FR-UC01'?{source:'Sénat · Gruppenverzeichnis',url:'https://www.senat.fr/senateurs/grp.html',load:async()=>({...parseFrenchSenate(await officialText('https://www.senat.fr/senateurs/grp.html',10000)),url:'https://www.senat.fr/senateurs/grp.html'})}:null;
 if(!config)return chamber;const r=await cached<Composition>('world:chamber-composition:v1:'+chamber.id,21600000,config.source,config.url,config.load);
 if(!r.data)return {...chamber,error:'Die aktuelle Zusammensetzung dieser Kammer ist derzeit nicht abrufbar.'};
 return {...chamber,name:chamber.id==='US-UC01'?'Senate':chamber.name,results:r.data.results,basis:'current',source:r.data.source||config.source,url:r.data.url,asOf:r.data.asOf,error:r.status==='stale'?'Letzter verfügbarer Stand; Aktualisierung derzeit nicht möglich.':undefined,note:r.data.note||'Zusammensetzung laut aktuellem Mitglieder-/Gruppenverzeichnis; getrennt vom Ergebnis der letzten Wahl.'};
}
