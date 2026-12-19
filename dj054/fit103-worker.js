// Reuse the wall audit's STL index in the worker. No vertex mutations.
function sampleFit103({vertices:v,faces:f,nodes,order,ray},samples){
 const hits=new Float64Array(samples.length*5);
 // Closest point on the plane if interior; otherwise test all three edges.
 function closest(p,face,slot,best){
  const a=f[face*3]*3,b=f[face*3+1]*3,c=f[face*3+2]*3;
  const x=v[a],y=v[a+1],z=v[a+2];
  const u=v[b]-x,w=v[b+1]-y,h=v[b+2]-z;
  const r=v[c]-x,s=v[c+1]-y,t=v[c+2]-z;
  const nx=w*t-h*s,ny=h*r-u*t,nz=u*s-w*r;
  const dx=p[0]-x,dy=p[1]-y,dz=p[2]-z;
  const norm=nx*nx+ny*ny+nz*nz,d=dx*nx+dy*ny+dz*nz;
  if(d*d>=best*norm)return best;
  const alpha=(dy*t-dz*s)*nx+(dz*r-dx*t)*ny+(dx*s-dy*r)*nz;
  const beta=(w*dz-h*dy)*nx+(h*dx-u*dz)*ny+(u*dy-w*dx)*nz;
  if(alpha>=0&&beta>=0&&alpha+beta<=norm){
   hits[slot+1]=p[0]-nx*d/norm;
   hits[slot+2]=p[1]-ny*d/norm;
   hits[slot+3]=p[2]-nz*d/norm;
   return d*d/norm;
  }
  for(let k=0;k<3;k++){
   const i=k===0?a:k===1?b:c,j=k===0?b:k===1?c:a;
   const ex=v[j]-v[i],ey=v[j+1]-v[i+1],ez=v[j+2]-v[i+2];
   const fraction=((p[0]-v[i])*ex+(p[1]-v[i+1])*ey+(p[2]-v[i+2])*ez)/(ex*ex+ey*ey+ez*ez);
   const m=Math.min(1,Math.max(0,fraction));
   const qx=v[i]+ex*m,qy=v[i+1]+ey*m,qz=v[i+2]+ez*m;
   const sq=(qx-p[0])**2+(qy-p[1])**2+(qz-p[2])**2;
   if(sq<best){
    best=sq;hits[slot+1]=qx;hits[slot+2]=qy;hits[slot+3]=qz;
   }
  }
  return best;
 }
 function lower(id,p){
  const {mn,mx}=nodes[id];
  let sq=0;
  for(let k=0;k<3;k++)sq+=Math.max(0,mn[k]-p[k],p[k]-mx[k])**2;
  return sq;
 }
 function visit(id,p,slot,best){
  const nd=nodes[id];
  if(nd.left<0){
   for(let i=nd.begin;i<nd.end;i++)best=closest(p,order[i],slot,best);
   return best;
  }
  let l=nd.left,r=nd.right,dl=lower(l,p),dr=lower(r,p);
  if(dl>dr){[l,r]=[r,l];[dl,dr]=[dr,dl]}
  if(dl<best)best=visit(l,p,slot,best);
  return dr<best?visit(r,p,slot,best):best;
 }
 for(let i=0;i<samples.length;i++){
  const {p,origin}=samples[i],slot=i*5;
  hits[slot]=Math.sqrt(visit(0,p,slot,Infinity));
  const len=Math.hypot(p[0],p[1]-origin[1]);
  const entry=ray(-1,origin,[p[0]/len,(p[1]-origin[1])/len,0]);
  hits[slot+4]=entry.hit<0?Infinity:entry.distance;
  if(!Number.isFinite(hits[slot]))throw Error('截圈最近点计算失败');
 }
 return hits;
}
