'use client';
import {useEffect,useRef} from 'react';

// Render a limited number of non-overlapping previews. Every other camera
// remains an individual map point/icon; cameras are never grouped.
export function WorldCameraPreviews({map,ready,features,active,onInspect}:{map:any;ready:boolean;features:any[];active:boolean;onInspect:(p:any)=>void}){
 const inspect=useRef(onInspect);inspect.current=onInspect;
 useEffect(()=>{if(!map||!ready)return;let closed=false,markers=new Map<string,any>(),frame=0;
  const base=['all',['==',['geometry-type'],'Point'],['!',['has','point_count']]];
  const clear=()=>{markers.forEach(m=>m.remove());markers.clear();if(map.getLayer('telemetry-points'))map.setFilter('telemetry-points',base);};
  let Marker:any;
  const draw=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
   if(closed)return;if(!active||map.getZoom()<11||!Marker){clear();return;}
   const width=map.getContainer().clientWidth,height=map.getContainer().clientHeight;
   const candidates=features.filter(f=>f.properties.image&&map.getBounds().contains(f.geometry.coordinates)).map(f=>({f,p:map.project(f.geometry.coordinates)})).filter(({p})=>p.x>32&&p.x<width-32&&p.y>40&&p.y<height-28).sort((a,b)=>((a.p.x-width/2)**2+(a.p.y-height/2)**2)-((b.p.x-width/2)**2+(b.p.y-height/2)**2));
   const groups:{x:number;y:number;items:any[];position:number[]}[]=[],hidden:string[]=[];
   for(const {f,p}of candidates){const old=groups.find(g=>Math.abs(g.x-p.x)<78&&Math.abs(g.y-p.y)<62);if(!old&&groups.length<60){groups.push({x:p.x,y:p.y,items:[f],position:f.geometry.coordinates});hidden.push(f.properties.id);}}
   const retained=new Set<string>();
   for(const g of groups){const p=g.items[0].properties,key=g.items.map(f=>f.properties.id).join('|')+'|'+p.image;retained.add(key);const previous=markers.get(key);if(previous){previous.setLngLat(g.position);continue;}const button=document.createElement('button');button.className='world-camera-thumb';button.type='button';button.title=p.title+' · '+p.source;button.setAttribute('aria-label',g.items.length>1?g.items.length+' Kameras · '+p.title:p.title+' · Kamera öffnen');
    const img=document.createElement('img');img.src=p.image;img.alt='';img.loading='lazy';img.decoding='async';img.onerror=()=>{img.remove();button.classList.add('image-unavailable');};button.appendChild(img);
    const caption=document.createElement('span');caption.textContent=g.items.length>1?g.items.length+' Kameras':(p.traffic?'Verkehr':'Webcam');button.appendChild(caption);
    const attribution=document.createElement('small');attribution.textContent=p.source==='Windy.com'?'Windy.com':'TfL';button.appendChild(attribution);
    button.addEventListener('click',e=>{e.stopPropagation();inspect.current(g.items.length===1?p:{title:g.items.length+' Kameras in diesem Bereich',members:g.items.map(f=>f.properties),description:'Kamera auswählen. Alle Bilder stammen aus öffentlich freigegebenen Anbieter-Feeds.'});});
    markers.set(key,new Marker({element:button,anchor:'center'}).setLngLat(g.position).addTo(map));
   }
   for(const [key,marker]of markers)if(!retained.has(key)){marker.remove();markers.delete(key);}
   if(map.getLayer('telemetry-points')&&!hidden.length)map.setFilter('telemetry-points',base);
   if(map.getLayer('telemetry-points')&&hidden.length)map.setFilter('telemetry-points',[...base,['!', ['in',['get','id'],['literal',hidden]]]]);
  });};
  import('maplibre-gl').then(m=>{Marker=m.Marker;if(!closed)draw();});map.on('moveend',draw);map.on('zoomend',draw);map.on('resize',draw);draw();
  return()=>{closed=true;cancelAnimationFrame(frame);map.off('moveend',draw);map.off('zoomend',draw);map.off('resize',draw);clear();};
 },[map,ready,features,active]);
 return null;
}
