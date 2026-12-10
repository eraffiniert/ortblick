import type {Election} from './election-model.ts';
import {electionScope} from './election-scope.ts';

// The archive spans several years; the map always represents one current calendar year.
export function currentElectionYear(now=new Date()){
 return Number(new Intl.DateTimeFormat('en',{year:'numeric',timeZone:'Europe/Berlin'}).format(now));
}
export function nationalParliamentElection(e:Election){
 if(electionScope(e)!=='national')return false;
 if(e.id.startsWith('ipu:'))return true; // IPU records identify a national parliamentary chamber.
 const title=e.title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 return /parliament|parlament|legislativ|bundestag|unterhaus|oberhaus|national assembly|national council|senate|senat|sangiin|shugi|riksdag|knesset|congress|congreso|chamber of deput|house of (representatives|commons|councillors)|house election|lok sabha/.test(title);
}
export function electionMapItems(items:Election[],year=currentElectionYear()){
 return items.filter(e=>e.date.slice(0,4)===String(year)&&(electionScope(e)==='regional'||nationalParliamentElection(e)));
}
