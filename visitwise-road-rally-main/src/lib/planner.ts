export type Lead = { id: string; name: string; area: string; lat: number; lng: number; score: number; demand: number; kind: string; opens: number; closes: number };
export type Leg = { minutes: number; km: number };
export type Matrix = (Leg | null)[][];
export type Settings = { start: number; deadline: number; visit: number; maxStops: number };
export type Stop = { lead: Lead; arrival: number; start: number; finish: number; wait: number; travel: number };
export type Plan = { stops: Stop[]; points: number; km: number; driving: number; waiting: number; returnTime: number; feasible: boolean };
// Fixed, fictional businesses and approximate sample coordinates. Not a real lead directory.
export const depot = { lat: 27.7046, lng: 85.3136, name: 'NEPA demo depot' };
export const leads: Lead[] = [
 { id:'L01',name:'Himalayan Trade Supplies',area:'Central Kathmandu · demo',lat:27.7104,lng:85.3102,score:9,demand:48,kind:'Wholesaler',opens:540,closes:720 },
 { id:'L02',name:'Valley Packaging House',area:'Northwest Kathmandu · demo',lat:27.7168,lng:85.3077,score:9,demand:56,kind:'Wholesaler',opens:570,closes:720 },
 { id:'L03',name:'Everest Grocery',area:'North Kathmandu · demo',lat:27.7242,lng:85.3214,score:6,demand:24,kind:'Retailer',opens:540,closes:690 },
 { id:'L04',name:'Namaste Wholesale',area:'Northeast Kathmandu · demo',lat:27.7200,lng:85.3350,score:9,demand:72,kind:'Wholesaler',opens:540,closes:720 },
 { id:'L05',name:'Metro Cleaning Supplies',area:'East Kathmandu · demo',lat:27.7075,lng:85.3320,score:9,demand:42,kind:'Distributor',opens:540,closes:720 },
 { id:'L06',name:'City Corner Mart',area:'Southeast Kathmandu · demo',lat:27.6978,lng:85.3288,score:6,demand:19,kind:'Retailer',opens:540,closes:720 },
 { id:'L07',name:'Greenline Distribution',area:'South Kathmandu · demo',lat:27.6880,lng:85.3130,score:7,demand:36,kind:'Distributor',opens:600,closes:720 },
 { id:'L08',name:'Kathmandu Trade Counter',area:'West Kathmandu · demo',lat:27.7008,lng:85.2998,score:8,demand:31,kind:'Wholesaler',opens:540,closes:660 },
];
export const defaults: Settings = { start:540,deadline:720,visit:20,maxStops:5 };
export const clock = (minutes: number) => { const m = Math.ceil(minutes); return `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`; };
export function demoMatrix(): Matrix {
 const points = [depot,...leads];
 return points.map(a=>points.map(b=> { const dy=(a.lat-b.lat)*111;const dx=(a.lng-b.lng)*98; const km=Math.hypot(dx,dy)*1.35; return { km,minutes:km===0?0:km*4+3 }; }));
}
export function evaluate(ids: string[], matrix: Matrix, settings: Settings): Plan {
 let time=settings.start, prev=0, km=0,driving=0,waiting=0,points=0;
 const stops: Stop[]=[]; let feasible=new Set(ids).size===ids.length && ids.length<=settings.maxStops;
 for(const id of ids){ const index=leads.findIndex(l=>l.id===id);const lead=leads[index]; const leg=matrix[prev]?.[index+1];
  if(!lead || !leg || lead.score<4){feasible=false;break;}
  const arrival=time+leg.minutes;const start=Math.max(arrival,lead.opens);const finish=start+settings.visit;const wait=start-arrival;
  stops.push({lead,arrival,start,finish,wait,travel:leg.minutes}); time=finish;km+=leg.km;driving+=leg.minutes;waiting+=wait;points+=lead.score;prev=index+1;
  if(finish>lead.closes)feasible=false;
 }
 const back=matrix[prev]?.[0];if(!back)feasible=false;
 km+=back?.km??0;driving+=back?.minutes??0;time+=back?.minutes??0;
 return {stops,points,km,driving,waiting,returnTime:time,feasible:feasible&&time<=settings.deadline};
}
export function optimize(matrix: Matrix, settings: Settings, eligible=leads.map(l=>l.id)): Plan {
 let best=evaluate([],matrix,settings);
 function search(ids:string[]){const plan=evaluate(ids,matrix,settings);
  if(plan.feasible && (plan.points>best.points || (plan.points===best.points && (plan.driving<best.driving-0.001 || (Math.abs(plan.driving-best.driving)<0.001 && ids.join(',')<best.stops.map(s=>s.lead.id).join(','))))))best=plan;
  // Do not prune by return time: road matrices can be asymmetric/non-metric.
  if(ids.length>=settings.maxStops)return;
  for(const id of eligible){if(!ids.includes(id))search([...ids,id]);}
 }
 search([]);return best;
}
export function decodePolyline(encoded: string): {lat:number;lng:number}[]{let index=0,lat=0,lng=0;const points:{lat:number;lng:number}[]=[];
 function next(){let result=0,shift=0,byte=0;do {if(index>=encoded.length || shift>30)throw new Error('Invalid route geometry');byte=encoded.charCodeAt(index++)-63;result|=(byte&31)<<shift;shift+=5;}while(byte>=32);return result&1?~(result>>1):result>>1;}
 while(index<encoded.length){lat+=next();lng+=next();points.push({lat:lat/1e5,lng:lng/1e5});}return points;
}
