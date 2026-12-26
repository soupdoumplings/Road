import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { depot, leads, optimize, evaluate, type Matrix } from './planner';
const input=z.object({start:z.number().int().min(480).max(660),deadline:z.number().int().min(600).max(1020),visit:z.number().int().min(10).max(45),maxStops:z.number().int().min(1).max(5),eligible:z.array(z.string()).min(1).max(8)}).refine(d=>d.deadline>d.start && new Set(d.eligible).size===d.eligible.length && d.eligible.every(id=>leads.some(l=>l.id===id)),'Invalid route settings');
const duration=(s:string)=>{if(!/^\d+(\.\d+)?s$/.test(s))throw new Error('Google returned an invalid driving duration.');return parseFloat(s)/60;};
export const getRoadPlan=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>input.parse(d)).handler(async({data})=>{
 const key=process.env['GOOGLE_MAPS_API_KEY'];const auth=process.env['LOVABLE_API_KEY'];if(!key||!auth)throw new Error('Google Maps connection is not ready.');
 const headers={'Authorization':`Bearer ${auth}`,'X-Connection-Api-Key':key,'Content-Type':'application/json'};
 async function call(path:string,body:object,mask:string){const response=await fetch(`https://connector-gateway.lovable.dev/google_maps/${path}`,{method:'POST',headers:{...headers,'X-Goog-FieldMask':mask},body:JSON.stringify(body),signal:AbortSignal.timeout(25000)});
  if(!response.ok){const detail=await response.text();console.error(`Google Maps [${response.status}]: ${detail}`);
   if(response.status===403){let reason='';try{reason=JSON.parse(detail)?.error?.details?.find((d:{reason?:string})=>d.reason)?.reason??'';}catch{}
    if(reason==='API_KEY_HTTP_REFERRER_BLOCKED')throw new Error('Google Maps server key is referrer-restricted. The key owner must allow server requests in Google Cloud Console.');
    if(reason==='API_KEY_SERVICE_BLOCKED')throw new Error('Google Maps server key does not allow Routes API. The key owner must add it in Google Cloud Console.');
   }
   throw new Error(`Google Maps could not calculate this route (${response.status}). Check the connection and usage allowance.`);
  }return response.json();
 }
 const points=[depot,...leads];const waypoint=(p:{lat:number;lng:number})=>({location:{latLng:{latitude:p.lat,longitude:p.lng}}});
 // One bounded 9×9 request, not per-lead fan-out or polling. No public upstream proxy.
 const raw=await call('routes/distanceMatrix/v2:computeRouteMatrix',{origins:points.map(p=>({waypoint:waypoint(p)})),destinations:points.map(p=>({waypoint:waypoint(p)})),travelMode:'DRIVE',routingPreference:'TRAFFIC_UNAWARE'},'originIndex,destinationIndex,status,condition,distanceMeters,duration');
 const cells=z.array(z.object({originIndex:z.number().optional(),destinationIndex:z.number().optional(),status:z.object({code:z.number().optional()}).optional(),condition:z.string().optional(),distanceMeters:z.number().nonnegative().optional(),duration:z.string().optional()})).parse(raw);
 const matrix:Matrix=points.map(()=>points.map(()=>null));
 for(const cell of cells){const i=cell.originIndex??0,j=cell.destinationIndex??0;if(!matrix[i]||j>=points.length)continue;if(cell.condition==='ROUTE_EXISTS'&&!(cell.status?.code)&&cell.duration)matrix[i]![j]={minutes:duration(cell.duration),km:(cell.distanceMeters??0)/1000};}
 const plan=optimize(matrix,data,data.eligible);if(!plan.stops.length)throw new Error('No reachable visits fit these opening hours and the return deadline. Try a shorter visit or later return.');
 const routeRaw=await call('routes/directions/v2:computeRoutes',{origin:waypoint(depot),destination:waypoint(depot),intermediates:plan.stops.map(s=>waypoint(s.lead)),travelMode:'DRIVE',routingPreference:'TRAFFIC_UNAWARE'},'routes.polyline.encodedPolyline,routes.legs.duration,routes.legs.distanceMeters');
 const route=z.object({routes:z.array(z.object({polyline:z.object({encodedPolyline:z.string().min(1)}),legs:z.array(z.object({duration:z.string(),distanceMeters:z.number().nonnegative().optional()}))}))}).parse(routeRaw).routes[0];
 if(!route || route.legs.length!==plan.stops.length+1)throw new Error('Google returned incomplete route details.');
 const order=[0,...plan.stops.map(s=>leads.findIndex(l=>l.id===s.lead.id)+1),0];
 route.legs.forEach((leg,i)=>{const from=order[i],to=order[i+1];if(from!==undefined&&to!==undefined&&matrix[from])matrix[from]![to]={minutes:duration(leg.duration),km:(leg.distanceMeters??0)/1000};});
 const checked=evaluate(plan.stops.map(s=>s.lead.id),matrix,data);if(!checked.feasible)throw new Error('The final road route no longer fits the schedule. Reduce visit duration or extend the deadline and recalculate.');
 return {plan:checked,baseline:evaluate(data.eligible.slice(0,data.maxStops),matrix,data),polyline:route.polyline.encodedPolyline};
});
