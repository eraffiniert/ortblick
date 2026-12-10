export const liveKinds=['aircraft','ships','cameras','fires','infrastructure','satellites'] as const;
export const liveSource=(kind:string)=>kind==='cameras'?'telemetry':'live-'+kind;
export const livePointLayer=(kind:string)=>kind==='cameras'?'telemetry-points':'live-'+kind+'-points';
export const liveGroupLayer=(kind:string)=>kind==='cameras'?'telemetry-groups':'live-'+kind+'-groups';
export const liveOverviewSource=(kind:string)=>'overview-'+kind;
export const liveOverviewLayer=(kind:string)=>'overview-'+kind+'-points';
export const overviewPaint=(color:any)=>({'circle-radius':['interpolate',['linear'],['zoom'],0,1.1,3,1.6,4,1.8,8,1.4,14,1.1],'circle-color':color,'circle-opacity':['interpolate',['linear'],['zoom'],0,.82,4,.7,10,.4],'circle-stroke-width':.25,'circle-stroke-color':'#061523'});
export const liveHitLayers=liveKinds.flatMap(k=>[livePointLayer(k),liveGroupLayer(k),liveOverviewLayer(k)]);
export function splitLiveFeatures(features:any[]){return Object.fromEntries(liveKinds.map(k=>[k,features.filter(f=>f.geometry?.type==='Point'&&f.properties?.kind===k)]));}
export const liveClusterOptions=(_kind:string)=>({cluster:false});
export const detailZoom=5;
export const mapSymbolSize=['interpolate',['linear'],['zoom'],5,.38,12,.46];
export const citySymbolSize=['interpolate',['linear'],['zoom'],1,.18,6,.23,10,.27];
export const isScalableMapLayer=(id:string)=>!/^(base-poi|city|place)/.test(id)&&/overview|^live-|^telemetry-|^event-symbols$|^conflict-symbols$|^context-symbols$/.test(id);

export function spatialSample<T extends {latitude:string;longitude:string}>(rows:T[],limit=30000):T[]{
 if(rows.length<=limit)return rows;const cells=new Map<string,T[]>();for(const row of rows){const key=Math.floor(+row.longitude*2)+':'+Math.floor(+row.latitude*2);const bucket=cells.get(key)||[];bucket.push(row);cells.set(key,bucket);}const buckets=[...cells.values()],out:T[]=[];for(let index=0;out.length<limit;index++){let added=false;for(const bucket of buckets){if(index<bucket.length){out.push(bucket[index]);added=true;if(out.length===limit)break;}}if(!added)break;}return out;
}

export const importantEvent=(category:string)=>['conflict','earthquake','volcano','storm'].includes(category);
export const liveDetailZoom=(_kind:string)=>detailZoom;

export function retainCatalogue(previous:any[],next:any[]){return [...new Map([...previous,...next].map(f=>[f.properties?.id||f.id||JSON.stringify(f.geometry),f])).values()];}

export const satelliteFocusZoom=(altitude:number)=>Math.max(-2,1.6-Math.log2(1+Math.max(0,Number(altitude)||0)/6371008.8));
