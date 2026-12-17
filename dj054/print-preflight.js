/* Geometry-only preflight; uses unchanged build output and original Manifold kernel. */
(() => {
'use strict';
const LABELS={front:'前脸',back:'后壳',insert:'口腔'};
function assembly(K,out){
 const solids={},pairs=[],trash=[];
 try{
  for(const key of Object.keys(LABELS)){
   const g=out[key];if(!g)continue;
   const m=new K.Manifold(new K.Mesh({numProp:3,vertProperties:g.v,triVerts:g.f}));trash.push(m);solids[key]=m;
   if(m.status()!=='NoError'||m.isEmpty())throw Error(LABELS[key]+' 实体检查异常：'+m.status());
   const pieces=m.decompose();trash.push(...pieces);
   if(pieces.length!==1)throw Error(LABELS[key]+' 存在游离实体 '+pieces.length);
  }
  const keys=Object.keys(solids);
  for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++){
   const a=keys[i],b=keys[j],m=solids[a].intersect(solids[b]);trash.push(m);
   const status=m.status(),volume=m.volume(),empty=m.isEmpty();
   pairs.push({a,b,status,empty,volume:Number.isFinite(volume)?volume:null,ok:status==='NoError'&&Number.isFinite(volume)&&(empty||Math.abs(volume)<=1e-4)});
  }
  return {pairs,ok:pairs.every(p=>p.ok),toleranceMm3:1e-4};
 }finally{for(const m of trash.reverse())if(!m.isDeleted())m.delete()}
}
function classify(s,key){
 const t=s.edges.boundary+s.edges.nonManifold+s.edges.winding+s.faces.zeroArea+s.faces.duplicates;
 const self=s.selfIntersection,w=s.wall;
 const shell=key!=='insert';
 const blocked=t>0||s.components.count!==1||!s.checks.closedOrientedEdges||!(s.signedVolume>0)||!self||!self.complete||self.potentialPairs>0;
 const warning=!!(w&&(w.rejected||w.topologyWarning||(shell&&(w.belowTarget||w.nearTarget))||!w.accepted));
 return {blocked,warning,shell};
}
async function run(K,out,analyze,progress=()=>{}){
 const parts={};
 for(const key of Object.keys(LABELS)){
  if(!out[key])continue;
  progress('检测'+LABELS[key]+'：实际 STL 壁厚与自交');
  const result=await analyze(out[key],key,(phase)=>progress(LABELS[key]+' · '+phase));
  parts[key]={...classify(result,key),result};
 }
 progress('复查实际前后壳与口腔实体干涉');
 const coupling=assembly(K,out);
 return {version:1,parts,assembly:coupling,blocked:!coupling.ok||Object.values(parts).some(p=>p.blocked),warning:Object.values(parts).some(p=>p.warning)};
}
globalThis.PrintPreflight={run,assembly,classify,LABELS};
})();
