// Plane through both normals. Centre the measured chord at the origin.
function section105(t,{vertices,faces,nodes,order,normal}){
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const origin=t.position.map((v,i)=>(v+t.hit[i])/2);
 const u=normal(t.sourceFace).map(x=>-x);
 let n=cross(u,normal(t.targetFace));
 if(Math.hypot(...n)<1e-6)n=cross(u,Math.abs(u[2])<.9?[0,0,1]:[1,0,0]);
 const len=Math.hypot(...n);n=n.map(x=>x/len);
 const v=cross(n,u),segments=[];
 function project(id){
  const a=origin.map((x,k)=>vertices[3*id+k]-x);
  return [dot(a,u),dot(a,v),dot(a,n)];
 }
 function visit(id){
  const b=nodes[id];
  // The displayed 12 x 8 mm window fits inside an 8 mm sphere.
  if(origin.some((x,k)=>x<b.mn[k]-8||x>b.mx[k]+8))return;
  if(b.left>=0){visit(b.left);visit(b.right);return}
  for(let j=b.begin;j<b.end;j++){
   const i=3*order[j],p=[project(faces[i]),project(faces[i+1]),project(faces[i+2])],cuts=[];
   for(let k=0;k<3;k++){
    const a=p[k],b=p[(k+1)%3];
    if((a[2]<0)===(b[2]<0))continue;
    const f=a[2]/(a[2]-b[2]);
    cuts.push([a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])]);
   }
   if(cuts.length!==2)continue;
   if([0,1].some(k=>Math.min(cuts[0][k],cuts[1][k])>8||Math.max(cuts[0][k],cuts[1][k])< -8))continue;
   segments.push(cuts.flat().map(x=>+x.toFixed(5)));
  }
 }
 visit(0);
 return {region:t.region,position:t.position,distance:t.distance,alignment:t.alignment,
  paired:t.paired,reverse:t.reverse,origin,u,v,segments};
}
