// Standalone Node entry for the single-agent route optimiser.
// Keep solve identical to the embedded copy in LeadAtlas.html (checked by test.js).
// Matrix index 0 is the current position, 1 the return point, 2+ optional sites.
function assert(ok,m){if(!ok)throw Error(m)}
function solve(P,M,t,end,s,back,goal,maxStops=Infinity){
 let ids=P.slice(2).map((_,i)=>i+2)
 function evalRoute(path){
 let at=t,last=0,travel=0,d=0,steps=[]
 for(let i of path){let p=P[i],m=M[last][i],arr=at+m,begin=Math.max(arr,p.a);at=begin+s
 if(at>p.b||at>end)return null
 travel+=m;d+=p.d;steps.push({i,arr,begin,at});last=i}
 if(back){travel+=M[last][1];at+=M[last][1]}
 return at>end?null:{path,steps,d,travel,at,score:goal==='n'?path.length:d}
 }
 function better(a,b){return a&&(!b||a.score>b.score||a.score===b.score&&(a.travel<b.travel||a.travel===b.travel&&a.at<b.at))}
 function greedy(mode){
 let path=[],used=new Set(),at=t,last=0
 while(path.length<maxStops){let next,best=Infinity,leave
 for(let i of ids){if(used.has(i))continue
 let p=P[i],m=M[last][i],f=Math.max(at+m,p.a)+s
 if(f>p.b||f+(back?M[i][1]:0)>end)continue
 let c=[m,-(goal==='n'?1:p.d)/(f-at),p.b,-p.d,f][mode]
 if(c<best){next=i;best=c;leave=f}}
 if(!next)break
 path.push(next);used.add(next);at=leave;last=next}
 return evalRoute(path)}
 let base=greedy(0),best=base
 assert(base,'Cannot return to the depot by shift end.')
 for(let i=1;i<=4;i++){let a=greedy(i);if(better(a,best))best=a}
 let budget=30000
 for(let pass=0;pass<16&&budget>0;pass++){
 let old=best,r=old.path,used=new Set(r)
 function test(path){budget--;let a=evalRoute(path);if(better(a,best))best=a}
 for(let i=0;i<r.length&&budget>0;i++)for(let j=i+1;j<r.length&&budget>0;j++)test([...r.slice(0,i),...r.slice(i,j+1).reverse(),...r.slice(j+1)])
 for(let x of ids){if(used.has(x)||budget<=0)continue
 for(let i=0;i<=r.length&&budget>0;i++){
 if(r.length<maxStops)test([...r.slice(0,i),x,...r.slice(i)])
 if(i<r.length&&budget>0)test([...r.slice(0,i),x,...r.slice(i+1)])}}
 if(best===old)break}
 return {best,base}
}
module.exports = {solve}
