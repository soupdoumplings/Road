const fs = require('node:fs')
const assert = require('node:assert/strict')
const {solve} = require('./solver')
const html = fs.readFileSync(__dirname + '/LeadAtlas.html', 'utf8')
assert.equal(html.slice(html.indexOf('function solve('),html.indexOf('function draw(')).trim(), solve.toString())
const loc = (d,a=0,b=60) => ({d,a,b})
const P = [{},{},loc(1),loc(15,10,25),loc(1),loc(100,0,4)]
const M = P.map((_,i)=>P.map((_,j)=>i===j||i+j===1?0:5))
M[3][1] = 12
const run = (end,back=true,goal='d') => solve(P,M,0,end,10,back,goal)
assert.deepEqual(run(32).best.path,[3])
assert.equal(run(32).best.at,32)
assert.deepEqual(run(31).best.path,[2])
assert.deepEqual(run(20,false).best.path,[3])
assert.equal(run(35,true,'n').best.path.length,2)
assert.deepEqual(run(4).best.path,[])
M[0][3]=Infinity
assert(!run(32).best.path.includes(3))
M[0][1]=Infinity
assert.throws(()=>run(4),/depot/)
for(let seed=1;seed<=30;seed++){
 const points=[{},{},...Array.from({length:14},(_,i)=>loc(1+(i*seed)%17,i*3,50+i*4))]
 const costs=points.map((_,i)=>points.map((_,j)=>i+j<=1||i===j?0:1+(seed*i+j*3)%15))
 for(const goal of ['d','n']){
  const {best,base}=solve(points,costs,0,95,6,true,goal)
  assert(best.score>=base.score)
  assert.equal(new Set(best.path).size,best.path.length)
  let t=0,last=0,demand=0
  for(const i of best.path){
   const p=points[i]
   t=Math.max(t+costs[last][i],p.a)+6
   assert(t<=p.b)
   demand+=p.d
   last=i
  }
  assert.equal(t+costs[last][1],best.at)
  assert(best.at<=95)
  assert.equal(demand,best.d)
 }
}
const cappedPoints = [{},{},...Array.from({length: 6}, () => loc(1, 0, 180))]
const cappedCosts = cappedPoints.map((_, i) => cappedPoints.map((_, j) => i === j ? 0 : 1))
assert.equal(solve(cappedPoints, cappedCosts, 0, 180, 20, true, 'n').best.path.length, 6)
const capped = solve(cappedPoints, cappedCosts, 0, 180, 20, true, 'n', 5)
assert.equal(capped.best.path.length, 5)
assert.equal(capped.base.path.length, 5)
assert.equal(capped.best.at, 106)
console.log('Passed scheduling edge cases, 60 scenario checks and browser solver parity.')
