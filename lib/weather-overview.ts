// Each country is an independent cached request. A slow CAP feed must not
// hold back warnings already received from other countries.
export async function weatherOverview(countries:string[],load:(iso:string)=>Promise<any>,update:(iso:string,value:any)=>void,signal?:AbortSignal){
 let cursor=0;
 await Promise.all(Array.from({length:Math.min(3,countries.length)},async()=>{
  while(cursor<countries.length&&!signal?.aborted){const iso=countries[cursor++];try{const value=await load(iso);if(!signal?.aborted)update(iso,value);}catch{if(!signal?.aborted)update(iso,{events:[],sources:[{id:'meteo-'+iso,name:'MeteoAlarm · '+iso,status:'error',url:'https://meteoalarm.org',fetchedAt:null,count:0,note:'Länderfeed derzeit nicht erreichbar.'}]});}}
 }));
}
