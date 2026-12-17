/* Conservative triangle intersection screening: inclusive contact, bounded work, nonadjacent pairs only. */
(() => {
'use strict';
function scan(vertices,faces,bounds,order,nodes,eps,progress=()=>{},limit=20000000){
 const maxPairs=1000, examples=[];
 let leafPairs=0,tested=0,hits=0,complete=true;
 const common=(i,j)=>{for(let a=0;a<3;a++)for(let b=0;b<3;b++)if(faces[3*i+a]===faces[3*j+b])return true;return false};
 const overlap=(a,b)=>a.mn[0]<=b.mx[0]+eps&&b.mn[0]<=a.mx[0]+eps&&a.mn[1]<=b.mx[1]+eps&&b.mn[1]<=a.mx[1]+eps&&a.mn[2]<=b.mx[2]+eps&&b.mn[2]<=a.mx[2]+eps;
 const overlapTri=(i,j)=>{i*=6;j*=6;for(let k=0;k<3;k++)if(bounds[i+k]>bounds[j+3+k]+eps||bounds[j+k]>bounds[i+3+k]+eps)return false;return true};
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const v=id=>[vertices[3*id],vertices[3*id+1],vertices[3*id+2]];
 function triangles(i,j){
  const A=[v(faces[3*i]),v(faces[3*i+1]),v(faces[3*i+2])],B=[v(faces[3*j]),v(faces[3*j+1]),v(faces[3*j+2])];
  // Shift to local origin for stable projections.
  const origin=A[0];for(let k=0;k<3;k++){A[k]=sub(A[k],origin);B[k]=sub(B[k],origin)}
  const e=A.map((p,k)=>sub(A[(k+1)%3],p)),f=B.map((p,k)=>sub(B[(k+1)%3],p));
  const n=cross(e[0],e[1]),m=cross(f[0],f[1]);
  const separated=axis=>{
   const len=Math.hypot(...axis);if(!len||!Number.isFinite(len))return false;
   const [a0,a1,a2]=A.map(p=>dot(p,axis)),[b0,b1,b2]=B.map(p=>dot(p,axis)),tol=eps*len;
   return Math.min(a0,a1,a2)>Math.max(b0,b1,b2)+tol||Math.min(b0,b1,b2)>Math.max(a0,a1,a2)+tol;
  };
  if(separated(n)||separated(m))return false;
  for(const a of e)for(const b of f)if(separated(cross(a,b)))return false;
  // In-plane edge axes also reject disjoint coplanar triangles; safe additional separating axes.
  for(const a of e)if(separated(cross(n,a)))return false;
  for(const b of f)if(separated(cross(m,b)))return false;
  return true;
 }
 function inspect(i,j){
  if(++leafPairs>limit){complete=false;return}
  if(i===j||!overlapTri(i,j)||common(i,j))return;
  tested++;
  if(triangles(i,j)){
   hits++;
   if(examples.length<32)examples.push({faceA:Math.min(i,j),faceB:Math.max(i,j),center:v(faces[3*i]).map((x,k)=>(x+v(faces[3*i+1])[k]+v(faces[3*i+2])[k])/3)});
   if(hits>=maxPairs)complete=false;
  }
 }
 const stack=[[0,0]];
 while(stack.length&&complete){
  const [i,j]=stack.pop(),a=nodes[i],b=nodes[j];if(!overlap(a,b))continue;
  if(i===j){
   if(a.left>=0)stack.push([a.left,a.left],[a.left,a.right],[a.right,a.right]);
   else for(let x=a.begin;x<a.end&&complete;x++)for(let y=x+1;y<a.end&&complete;y++)inspect(order[x],order[y]);
  } else if(a.left<0&&b.left<0){
   for(let x=a.begin;x<a.end&&complete;x++)for(let y=b.begin;y<b.end&&complete;y++)inspect(order[x],order[y]);
  }else if(b.left<0||a.left>=0&&a.end-a.begin>=b.end-b.begin)stack.push([a.left,j],[a.right,j]);
  else stack.push([i,b.left],[i,b.right]);
 }
 return {method:'AABB BVH + triangle separating axes incl. coplanar, nonadjacent only',complete,potentialPairs:hits,leafPairs,tested,epsilon:eps,examples,excluded:'共享任何顶点的面；数值近接触也可能计入，非严格无自交证明'};
}
globalThis.PrintIntersection={scan};
})();
