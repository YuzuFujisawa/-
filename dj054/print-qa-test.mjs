import './print-intersection.js';import './print-wall.js';import './print-stl.js';
import assert from 'node:assert/strict';import fs from 'node:fs';
function stl(t){const b=new ArrayBuffer(84+t.length*50),d=new DataView(b);d.setUint32(80,t.length,true);t.forEach((f,i)=>f.flat().forEach((x,j)=>d.setFloat32(84+i*50+12+j*4,x,true)));return b}
const T=[[0,0,0],[2,0,0],[0,2,0]];
const inspect=t=>STLAudit.inspect(stl(t),{wall:{target:3,samples:30,selfCheck:true}}).summary;
assert.equal(inspect([T,[[.5,.5,-1],[.5,.5,1],[1.5,.5,0]]]).selfIntersection.potentialPairs,1);
assert.equal(inspect([T,[[1.2,1.2,0],[2,1.2,0],[1.2,2,0]]]).selfIntersection.potentialPairs,0);
assert.equal(inspect([T,[[.2,.2,0],[.9,.2,0],[.2,.9,0]]]).selfIntersection.potentialPairs,1);
assert.equal(inspect([T,[[0,0,0],[0,2,0],[0,0,2]]]).selfIntersection.potentialPairs,0);
assert.equal(STLAudit.inspect(stl([T,[[.5,.5,-1],[.5,.5,1],[1.5,.5,0]]]),{wall:{target:3,samples:30,selfCheck:true,pairLimit:0.5}}).summary.selfIntersection.complete,false);
const parallel=inspect([T,[[0,0,-1],[0,2,-1],[2,0,-1]]]).wall;
assert(parallel.belowTarget>0);
assert.equal(parallel.thinSharedVertex,0);
assert.equal(parallel.thinSamples[0].sharedVertex,false);
console.log('PASS crossings, coplanar overlap, disjoint overlapping AABB, shared vertex exclusion, bounded work');
for(const file of process.argv.slice(2)){const b=fs.readFileSync(file);const start=performance.now(),s=STLAudit.inspect(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),{wall:{target:3,samples:8000,selfCheck:true}}).summary;console.log(JSON.stringify({file,triangles:s.triangles,wallMedian:s.wall.median,below:s.wall.belowTarget,accepted:s.wall.accepted,self:s.selfIntersection,elapsedMs:Math.round(performance.now()-start)}))}
