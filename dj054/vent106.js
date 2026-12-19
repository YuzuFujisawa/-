// Keep the 48 original XZ segments as the through aperture. Shape the
// two end rings to the actual rear surfaces before trimming the rim.
function vent106(hole,outer,inner){
 const N=hole.length,flared=portOffset(hole,.44),bounds=flared.map(([x,z])=>[x,-z]);
 function rear(g){
  const p=new Float32Array(g.v);
  for(let i=1;i<p.length;i+=3)p[i]=-p[i];
  const sample=portSurface(p,g.f,bounds);
  return ([x,z])=>{
   try{return -sample(x,-z)}
   catch{throw Error('下排通风孔超出后壳投影范围')}
  };
 }
 const a=rear(inner),b=rear(outer),v=[],f=[];
 // Preserve a straight land even on a shallow section of the rear shell.
 const depth=hole.map(p=>Math.min(.74,(b(p)-a(p)-3.25)/2));
 if(depth.some(d=>!(d>.05)))throw Error('通风孔倒角余量不足');
 for(let j=0;j<6;j++){
  const ring=j===2||j===3?hole:flared;
  for(let i=0;i<N;i++){
   const p=ring[i],y=j===0?69:j===1?a(p)-.15:j===2?a(p)+depth[i]:j===3?b(p)-depth[i]:j===4?b(p)+.15:205;
   v.push(p[0],y,p[1]);
   if(j){
    const u=(j-1)*N+i,w=(j-1)*N+(i+1)%N;
    f.push(u,w+N,w,u,u+N,w+N);
   }
  }
 }
 for(let j of [0,5]){
  const center=v.length/3;
  v.push(hole.reduce((s,p)=>s+p[0],0)/N,j?205:69,hole.reduce((s,p)=>s+p[1],0)/N);
  for(let i=0;i<N;i++){
   const u=j*N+i,w=j*N+(i+1)%N;
   f.push(center,j?w:u,j?u:w);
  }
 }
 return {v:Float32Array.from(v),f:Uint32Array.from(f)};
}
