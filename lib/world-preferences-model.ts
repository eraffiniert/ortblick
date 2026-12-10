export const eventLayerIds=['travel','earthquake','storm','fire','flood','volcano','conflict','war','drought','health','weather','tsunami','space','other'];
export const telemetryLayerIds=['aircraft','ships','cameras','fires','infrastructure','satellites'];
export type WorldPreferences={detailWidth:number;elections:boolean;pointScale:number;eventLayers:string[];liveLayers:string[];radar:boolean;infrared:boolean;sunlight:boolean;satelliteImage:boolean;density:boolean;showRegions:boolean;showPlaces:boolean;basis:string};
export const defaultWorldPreferences:WorldPreferences={detailWidth:360,elections:true,pointScale:1.5,eventLayers:eventLayerIds,liveLayers:['aircraft'],radar:false,infrared:false,sunlight:true,satelliteImage:false,density:false,showRegions:true,showPlaces:false,basis:'aa'};
export function worldPreferencePatch(value:unknown):Partial<WorldPreferences>{
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Ungültige Karteneinstellungen.');
 const out:Record<string,unknown>={};for(const [key,v]of Object.entries(value)){
  if(key==='detailWidth'){if(typeof v!=='number'||!Number.isFinite(v)||v<280||v>720)throw Error('Detailbreite muss zwischen 280 und 720 Pixel liegen.');out[key]=Math.round(v);}
  else if(key==='pointScale'){if(typeof v!=='number'||!Number.isFinite(v)||v<.6||v>3)throw Error('Symbolgröße muss zwischen 60 und 300 Prozent liegen.');out[key]=Math.round(v*100)/100;}
  else if(key==='eventLayers'||key==='liveLayers'){const allowed=key==='eventLayers'?eventLayerIds:telemetryLayerIds;if(!Array.isArray(v)||v.length>30||v.some(x=>typeof x!=='string'||!allowed.includes(x)))throw Error('Unbekannte Datenebene.');out[key]=[...new Set(v)];}
  else if(key==='basis'){if(typeof v!=='string'||!['aa','us','uk','fr'].includes(v))throw Error('Unbekannte Reisequelle.');out[key]=v;}
  else if(['elections','radar','infrared','sunlight','satelliteImage','density','showRegions','showPlaces'].includes(key)){if(typeof v!=='boolean')throw Error('Ungültige Ebenenauswahl.');out[key]=v;}
  else throw Error('Unbekannte Karteneinstellung.');
 }return out;
}
export function readWorldPreferences(value:unknown):WorldPreferences{try{return {...defaultWorldPreferences,...worldPreferencePatch(value)};}catch{return {...defaultWorldPreferences};}}
// Keep zoom expressions at the top level, as required by MapLibre styles.
export function scaleMapSize(value:any,factor:number):any{if(typeof value==='number')return value*factor;if(!Array.isArray(value))return value;if(value[0]==='interpolate'){const out=[...value];for(let i=4;i<out.length;i+=2)out[i]=scaleMapSize(out[i],factor);return out;}if(value[0]==='step'){const out=[...value];out[2]=scaleMapSize(out[2],factor);for(let i=4;i<out.length;i+=2)out[i]=scaleMapSize(out[i],factor);return out;}return ['*',factor,value];}
