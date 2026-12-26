import {useEffect,useRef,useState} from 'react';
import {depot,leads,decodePolyline,type Plan} from '@/lib/planner';
import {MapPin} from 'lucide-react';
type MapApi={Map:new(el:HTMLElement,options:object)=>{fitBounds:(b:unknown)=>void};Marker:new(options:object)=>{setMap:(m:null)=>void};Polyline:new(options:object)=>{setMap:(m:null)=>void};LatLngBounds:new()=>{extend:(p:object)=>void}};
declare global {interface Window {google?:{maps:MapApi};nepaMapReady?:()=>void}}
export default function RouteMap({plan,polyline,selected,onSelect}:{plan:Plan;polyline:string|null;selected:string|null;onSelect:(id:string)=>void}){
 const el=useRef<HTMLDivElement>(null);const map=useRef<InstanceType<MapApi['Map']>|null>(null);const [ready,setReady]=useState(false);const[error,setError]=useState('');
 useEffect(()=>{let active=true;const init=()=>{if(!active||!el.current||!window.google)return;map.current=new window.google.maps.Map(el.current,{center:depot,zoom:13,mapTypeControl:true,streetViewControl:false,fullscreenControl:true,clickableIcons:false,gestureHandling:'greedy',styles:[{featureType:'poi',stylers:[{visibility:'off'}]}]});setReady(true);};
 if(window.google?.maps){init();return()=>{active=false;};}
 const key=import.meta.env['VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY'];if(!key){setError('Connect Google Maps to display the street map.');return;}
 window.nepaMapReady=init;let script=document.getElementById('nepa-google-maps') as HTMLScriptElement|null;
 if(!script){script=document.createElement('script');script.id='nepa-google-maps';script.async=true;script.src=`https://maps.googleapis.com/maps/api/js?key=${key}&loading=async&callback=nepaMapReady&language=en&region=NP&channel=${import.meta.env['VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID']??''}`;script.onerror=()=>setError('Google Maps could not load. Check your connection and refresh.');document.head.appendChild(script);}
 return()=>{active=false;};
 },[]);
 useEffect(()=>{const g=window.google?.maps;if(!g||!map.current||!ready)return;const bounds=new g.LatLngBounds();const ordered=plan.stops.map(s=>s.lead.id);const markers=[new g.Marker({map:map.current,position:depot,title:'NEPA demo depot',label:{text:'D',color:'white'},icon:{path:0,scale:12,fillColor:'#173f36',fillOpacity:1,strokeColor:'white',strokeWeight:3}})];
 bounds.extend(depot);
 for(const lead of leads){const i=ordered.indexOf(lead.id);const marker=new g.Marker({map:map.current,position:lead,title:lead.name,label:i>=0?{text:String(i+1),color:'white'}:undefined,opacity:selected&&selected!==lead.id?0.55:1,icon:{path:0,scale:i>=0?13:7,fillColor:i>=0?'#21775e':'#9baba2',fillOpacity:1,strokeColor:'white',strokeWeight:3}});(marker as unknown as {addListener:(name:string,fn:()=>void)=>void}).addListener('click',()=>onSelect(lead.id));markers.push(marker);bounds.extend(lead);}
 const path=polyline?decodePolyline(polyline):[depot,...plan.stops.map(s=>s.lead),depot];
 const line=new g.Polyline({map:map.current,path,strokeColor:'#21775e',strokeOpacity:polyline?0.9:0,strokeWeight:5,...(!polyline?{icons:[{icon:{path:'M 0,-1 0,1',strokeOpacity:0.8,scale:3},offset:'0',repeat:'13px'}]}:{})});map.current.fitBounds(bounds);
 return()=>{markers.forEach(m=>m.setMap(null));line.setMap(null);};
 },[plan,polyline,ready,selected,onSelect]);
 return <div className="map-wrapper"><div ref={el} className="google-map" aria-label="Kathmandu Google street map"/>{!ready&&<div className="map-loading"><MapPin size={30}/><strong>{error||'Loading Kathmandu street map…'}</strong><span>Google Maps · interactive streets and satellite view</span></div>}<div className="map-key"><span className="key-dot"/>Selected visits <span className="key-dot other"/>Other leads <b>{polyline?'Google road route':'Illustrative path · not roads'}</b></div></div>;
}
