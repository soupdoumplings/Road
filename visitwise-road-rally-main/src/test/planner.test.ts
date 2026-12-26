import { describe,it,expect } from 'vitest';
import { leads,evaluate,optimize,defaults,type Matrix } from '@/lib/planner';
const matrix=():Matrix=>Array.from({length:9},(_,i)=>Array.from({length:9},(_,j)=>({minutes:i===j?0:5,km:i===j?0:1})));
describe('Value-first feasible route planning',()=>{
 it('prioritizes high-value stops over lower-value leads',()=>{const plan=optimize(matrix(),{...defaults,maxStops:1},['L03','L01']);expect(plan.stops.map(s=>s.lead.id)).toEqual(['L01']);});
 it('waits until opening before starting the full visit',()=>{const plan=evaluate(['L02'],matrix(),defaults);expect(plan.stops[0]?.start).toBe(570);expect(plan.stops[0]?.wait).toBe(25);expect(plan.stops[0]?.finish).toBe(590);});
 it('rejects a visit that finishes after closing',()=>{expect(evaluate(['L08'],matrix(),{...defaults,start:650}).feasible).toBe(false);});
 it('counts the depot return leg in the deadline',()=>{const plan=evaluate(['L01'],matrix(),{...defaults,deadline:569});expect(plan.returnTime).toBe(570);expect(plan.feasible).toBe(false);});
 it('never repeats leads or exceeds five visits',()=>{const plan=optimize(matrix(),defaults);expect(plan.stops.length).toBe(5);expect(new Set(plan.stops.map(s=>s.lead.id)).size).toBe(5);});
 it('keeps unreachable road legs unavailable',()=>{const m=matrix();m[1]![0]=null;expect(evaluate(['L01'],m,defaults).feasible).toBe(false);});
 it('uses driving time to break equal-value ties',()=>{const m=matrix();m[0]![1]={minutes:30,km:1};expect(optimize(m,{...defaults,maxStops:1},['L01','L04']).stops[0]?.lead.id).toBe('L04');});
});
