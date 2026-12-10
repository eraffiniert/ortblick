import {newsQuery} from './world-news-model.ts';
import type {NewsCandidate,NewsScope} from './world-news-model';
import {textOnly,safeUrl,isoDate} from './world-model.ts';
export async function guardianSearch(key:string,scope:NewsScope,fetcher:typeof fetch=fetch):Promise<NewsCandidate[]>{
 const params=new URLSearchParams({'api-key':key,q:newsQuery(scope.country,scope.region,' AND ',scope.election?.date.slice(0,4)),'from-date':new Date(Date.now()-(scope.country?7:2)*86400000).toISOString().slice(0,10),'page-size':'50','order-by':'newest','show-fields':'trailText','show-tags':'keyword'});
 const response=await fetcher('https://content.guardianapis.com/search?'+params,{headers:{Accept:'application/json','User-Agent':'OrtBlick/1.0 (private non-commercial news reader)'},signal:AbortSignal.timeout(6000)});
 if(!response.ok){try{await response.body?.cancel();}catch{}throw Error(response.status===401||response.status===403?'Guardian-Suchzugang abgelehnt. Eigenen Developer-Key prüfen.':response.status===429?'Guardian-Abrufkontingent erreicht. Später erneut versuchen.':'Guardian-Suche: HTTP '+response.status);}
 const d:any=await response.json();if(d.response?.status!=='ok'||!Array.isArray(d.response.results))throw Error('Guardian-Antwort nicht erkannt.');
 return d.response.results.flatMap((r:any)=>{const url=safeUrl(r.webUrl),title=textOnly(r.webTitle,300);return url&&title?[{id:url,url,title,summary:textOnly(r.fields?.trailText,1200),source:'The Guardian · Suche',publisher:'The Guardian',language:'en',publishedAt:isoDate(r.webPublicationDate),dateKind:'published' as const,locationTerms:(r.tags||[]).filter((t:any)=>t.type==='keyword').map((t:any)=>textOnly(t.webTitle,100))}]:[];});
}
