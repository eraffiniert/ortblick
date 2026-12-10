import type {Envelope} from './types';
export function routeForMode(r:Envelope|null,mode:string):Envelope|null{if(!r)return null;if(r.data){if(r.data.mode&&r.data.mode!==mode)return null;if(!r.data.mode)return null;}else if(r.requestMode&&r.requestMode!==mode)return null;return r;}
export function routesForMode(r:Envelope|null,mode:string){const data=routeForMode(r,mode)?.data;if(!Array.isArray(data?.routes))return [];return data.routes.filter((rt:any)=>{if(!rt||!Number.isFinite(rt.duration))return false;return Number.isFinite(rt.distance)&&Array.isArray(rt.geometry?.coordinates);});}
