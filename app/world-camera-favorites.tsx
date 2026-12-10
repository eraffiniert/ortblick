'use client';
import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {Star} from 'lucide-react';
import type {ExploreItem} from '@/lib/world-explore';
type Favorites={items:ExploreItem[];ready:boolean;saving:boolean;error:string;toggle:(item:ExploreItem)=>Promise<void>};
const Context=createContext<Favorites>({items:[],ready:false,saving:false,error:'',toggle:async()=>{}});
export function CameraFavoritesProvider({children}:{children:ReactNode}){
 const [items,setItems]=useState<ExploreItem[]>([]),[ready,setReady]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState('');
 useEffect(()=>{let closed=false;fetch('/api/world/camera-favorites',{cache:'no-store'}).then(async r=>{if(!r.ok)throw Error();return r.json();}).then((d:any)=>{if(!closed){setItems(d.items);setReady(true);}}).catch(()=>{if(!closed)setError('Favoriten konnten nicht geladen werden. Bitte die Seite neu laden.');});return()=>{closed=true;};},[]);
 async function toggle(item:ExploreItem){if(!ready||saving)return;const exists=items.some(f=>f.id===item.id);setSaving(true);setError('');try{const r=await fetch('/api/world/camera-favorites',{method:exists?'DELETE':'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(exists?{id:item.id}:{...item,coordinates:item.coordinates?.slice(0,2),payload:Object.fromEntries(Object.entries(item.payload||{}).filter(([,v])=>v!==null&&v!==''))})});if(!r.ok)throw Error();setItems(old=>exists?old.filter(f=>f.id!==item.id):[item,...old]);}catch{setError('Favorit nicht gespeichert. Bitte erneut versuchen.');}finally{setSaving(false);}}
 return <Context.Provider value={{items,ready,saving,error,toggle}}>{children}</Context.Provider>;
}
export const useCameraFavorites=()=>useContext(Context);
export function CameraDetailFavorite({camera}:{camera:any}){const favorites=useCameraFavorites(),saved=favorites.items.find(f=>f.id===camera.id),coordinates=camera.coordinates||saved?.coordinates;return <div className="camera-detail-favorite"><button className="camera-favorite-star" disabled={!favorites.ready||favorites.saving||!coordinates} aria-pressed={!!saved} onClick={()=>favorites.toggle({id:camera.id,title:camera.title,source:camera.source,coordinates,payload:camera})}><Star size={15} fill={saved?'currentColor':'none'}/>{saved?'Favorisiert':'Webcam merken'}</button>{favorites.error&&<p className="camera-favorite-error" role="status">{favorites.error}</p>}</div>;}
