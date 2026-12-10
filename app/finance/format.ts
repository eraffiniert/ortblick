export const number=(v:number|undefined,d=2)=>typeof v==='number'&&Number.isFinite(v)?v.toLocaleString('de-DE',{maximumFractionDigits:d}):'–';
export const compact=(v:number|undefined,currency?:string)=>typeof v==='number'&&Number.isFinite(v)?new Intl.NumberFormat('de-DE',{notation:'compact',maximumFractionDigits:2}).format(v)+(currency?' '+currency:''):'–';
export const money=(v:number|undefined,currency?:string)=>typeof v==='number'&&Number.isFinite(v)?number(v,v<1?4:2)+(currency?' '+currency:''):'–';
export const pct=(v:number|undefined,plus=false)=>typeof v==='number'&&Number.isFinite(v)?(plus&&v>0?'+':'')+number(v)+' %':'–';
export const date=(v:string|number|undefined)=>v?new Date(v).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Europe/Berlin'}):'Nicht ausgewiesen';
export const stamp=(v:string|number|undefined)=>v?new Date(v).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'}):'Nicht ausgewiesen';
