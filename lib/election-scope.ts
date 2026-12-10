import type {Election} from './election-model.ts';
export function electionScope(e:Election):'national'|'regional'|null{
 if(e.id.startsWith('ipu:')||e.id.startsWith('tse:'))return e.region?'regional':'national';
 const title=e.title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 // A province-wide collection of municipal elections is still local, as are party primaries and single-seat contests.
 if(/mayor|burgermeister|municipal|kommunal|city council|district council|local election|local government|gemeinderat|stadtrat|county|borough|arrondissement|ward |by[ -]?election|nachwahl|erganzungswahl|primary|primaries|leadership|party presidential|party.*president|president.*party|judicial|judge|richter|supreme court|constitutional court|senatorial district|constituency|bezirksverordnet|bezirkswahl|bezirksrat/.test(title))return null;
 // National-election result breakdowns and individual constituencies are not separate elections.
 if(/canadian federal election in |ontario provincial election in /.test(title))return null;
 if(/landtag|regional|provincial|province|state (election|assembly|legislative)|gubernatorial|governor|gouverneur|regionalparlament|assembly election|legislative assembly|abgeordnetenhaus|burgerschaft|cantonal|canton |grand council|scottish|welsh|senedd|london assembly|prefectur/.test(title))return 'regional';
 if(e.region&&e.regionLevel===1)return 'regional';
 if(/prasident|president|presidential|presidentschaft|parliament|parlaments|federal|national assembly|national council|general election|legislative|legislativ|senate|senat|sangiin|shugi|bundestag|unterhaus|riksdag|knesset|congress|congreso|chamber of deput|house of (representatives|commons)|house election|lok sabha|national election|nationalwahlen/.test(title))return e.region?'regional':'national';
 return null;
}
export function filterMajorElections(items:Election[]){return items.filter(e=>electionScope(e)!==null);}
export function regionNameKey(s:string){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\b(state|province|prefecture|region|oblast|governorate|voivodeship|canton|land|krai|metropolis|to)\b/g,'').replace(/[^a-z0-9]/g,'');}
const aliases:Record<string,string>={bavaria:'bayern',hesse:'hessen',saxony:'sachsen',saxonyanhalt:'sachsenanhalt',mecklenburgwesternpomerania:'mecklenburgvorpommern',rhinelandpalatinate:'rheinlandpfalz',thuringia:'thuringen',lowerSaxony:'niedersachsen','lower saxony':'niedersachsen',northRhineWestphalia:'nordrheinwestfalen',westbengal:'westbengal',valenciancountry:'comunidadvalenciana',valenciancommunity:'comunidadvalenciana',catalonia:'cataluna',basquecountry:'paisvasco',scotland:'scotland',wales:'wales'};
export function sameElectionRegion(a:string,b:string){const key=(v:string)=>{const k=regionNameKey(v);return Object.entries(aliases).find(([alias])=>regionNameKey(alias)===k)?.[1]||k;};return key(a)===key(b);}
