/* Read-only, sampled normal-ray thickness. The nearest hit is not proof of physical wall thickness. */
(() => {
'use strict';
// Classify the origin of each accepted ray on the exported DJ054 mesh.
// This is a location hint. Aperture edges can yield short, oblique hits.
function regionCounter(part,loops){
 if(part!=='front'&&part!=='back')return null;
 const rows={};
 for(const name of part==='front'?['眼眶附近','视窗附近','鼻下及口周','其余前脸']:['通风孔附近','颈口附近','其余后壳'])
  rows[name]={accepted:0,below:0,opposing:0,shared:0,minimum:null,position:null};
 function near(loop,x,t){
  if(!loop?.length)return false;
  let a=loop[loop.length-1];
  for(const b of loop){
   const u=b[0]-a[0],v=b[1]-a[1],dx=x-a[0],dt=t-a[1];
   const k=Math.max(0,Math.min(1,(dx*u+dt*v)/(u*u+v*v||1)));
   if((dx-k*u)**2+(dt-k*v)**2<=25)return true;
   a=b;
  }
  return false;
 }
 function locate([X,y,z]){
  const x=Math.abs(X),t=-z;
  if(part==='back'){
   const col=Math.round(x/32),row=Math.round((z+60)/35);
   if(y>=68&&col<=2&&row>=0&&row<=4&&!(col===2&&row===4)&&
      (x-32*col)**2+(z+60-35*row)**2<=13**2)return '通风孔附近';
   if(z<=-65&&Math.abs(Math.hypot(x/79,(y-36)/85)-1)<.09)return '颈口附近';
   return '其余后壳';
  }
  if(y<-17&&near(loops?.eye,x,t))return '眼眶附近';
  if(y<-35&&near(loops?.port,x,t))return '视窗附近';
  if(y<-60&&x<=30&&t>=65&&t<=138)return '鼻下及口周';
  return '其余前脸';
 }
 function count(pt,distance,below,shared,alignment){
  const r=rows[locate(pt)];
  r.accepted++;
  if(below){r.below++;if(alignment>=.95)r.opposing++;if(shared)r.shared++}
  if(r.minimum===null||distance<r.minimum){r.minimum=distance;r.position=pt}
 }
 return {rows,count};
}
function measure(vertices,faces,valid,lo,hi,options,progress){
 const target=Number(options.target),requested=Number(options.samples);
 if(!Number.isFinite(target)||target<=0||target>1e8)throw Error('目标壁厚必须为正数。');
 if(!Number.isInteger(requested)||requested<1||requested>20000)throw Error('抽样数量必须在 1–20000 范围内。');
 const F=valid.length,diag=Math.hypot(...hi.map((x,k)=>x-lo[k]));
 const eps=Math.max(diag*1e-9,Number.EPSILON*64*Math.max(1,...lo.map(Math.abs),...hi.map(Math.abs)));
 // Triangular bounds and centroids in original coordinates, plus cumulative surface area.
 const bounds=new Float64Array(F*6),centers=new Float64Array(F*3),areas=new Float64Array(F),order=new Uint32Array(valid.reduce((a,b)=>a+b,0));
 let n=0,total=0;
 for(let i=0;i<F;i++){
  if(!valid[i])continue;
  order[n++]=i;
  const a=faces[3*i]*3,b=faces[3*i+1]*3,c=faces[3*i+2]*3;
  for(let k=0;k<3;k++){const x=vertices[a+k],y=vertices[b+k],z=vertices[c+k];bounds[6*i+k]=Math.min(x,y,z);bounds[6*i+3+k]=Math.max(x,y,z);centers[3*i+k]=(x+y+z)/3}
  const ux=vertices[b]-vertices[a],uy=vertices[b+1]-vertices[a+1],uz=vertices[b+2]-vertices[a+2],vx=vertices[c]-vertices[a],vy=vertices[c+1]-vertices[a+1],vz=vertices[c+2]-vertices[a+2];
  areas[i]=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2;total+=areas[i];
 }
 progress('建立壁厚空间索引',.78);
 const nodes=[];
 function split(begin,end,mid,axis){
  // In-place quickselect; exact median and bounded recursion even on equal coordinates.
  let l=begin,r=end-1;
  while(l<r){
   const p=centers[3*order[(l+r)>>>1]+axis];let a=l,b=r;
   while(a<=b){while(centers[3*order[a]+axis]<p)a++;while(centers[3*order[b]+axis]>p)b--;if(a<=b){const t=order[a];order[a++]=order[b];order[b--]=t}}
   if(mid<=b)r=b;else if(mid>=a)l=a;else break;
  }
 }
 function node(begin,end){
  const mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity],cmn=[Infinity,Infinity,Infinity],cmx=[-Infinity,-Infinity,-Infinity];
  for(let j=begin;j<end;j++){const t=order[j];for(let k=0;k<3;k++){mn[k]=Math.min(mn[k],bounds[6*t+k]);mx[k]=Math.max(mx[k],bounds[6*t+3+k]);cmn[k]=Math.min(cmn[k],centers[3*t+k]);cmx[k]=Math.max(cmx[k],centers[3*t+k]);}}
  const id=nodes.length;nodes.push({mn,mx,begin,end,left:-1,right:-1});
  if(end-begin>12){let axis=0;for(let k=1;k<3;k++)if(cmx[k]-cmn[k]>cmx[axis]-cmn[axis])axis=k;const mid=(begin+end)>>>1;split(begin,end,mid,axis);nodes[id].left=node(begin,mid);nodes[id].right=node(mid,end)}
  return id;
 }
 node(0,n);
 const box=(nd,p,d,max)=>{let a=eps,b=max;for(let k=0;k<3;k++){if(Math.abs(d[k])<1e-15){if(p[k]<nd.mn[k]-eps||p[k]>nd.mx[k]+eps)return Infinity;continue}let x=(nd.mn[k]-eps-p[k])/d[k],y=(nd.mx[k]+eps-p[k])/d[k];if(x>y){const t=x;x=y;y=t}a=Math.max(a,x);b=Math.min(b,y);if(a>b)return Infinity}return a};
 function normal(i){const a=faces[3*i]*3,b=faces[3*i+1]*3,c=faces[3*i+2]*3,ux=vertices[b]-vertices[a],uy=vertices[b+1]-vertices[a+1],uz=vertices[b+2]-vertices[a+2],vx=vertices[c]-vertices[a],vy=vertices[c+1]-vertices[a+1],vz=vertices[c+2]-vertices[a+2];const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.hypot(x,y,z);return [x/l,y/l,z/l]}
 function intersect(i,p,d,best){
  const a=faces[3*i]*3,b=faces[3*i+1]*3,c=faces[3*i+2]*3;
  const ux=vertices[b]-vertices[a],uy=vertices[b+1]-vertices[a+1],uz=vertices[b+2]-vertices[a+2],vx=vertices[c]-vertices[a],vy=vertices[c+1]-vertices[a+1],vz=vertices[c+2]-vertices[a+2];
  const qx=d[1]*vz-d[2]*vy,qy=d[2]*vx-d[0]*vz,qz=d[0]*vy-d[1]*vx,det=ux*qx+uy*qy+uz*qz;
  if(Math.abs(det)<=1e-12*2*areas[i])return Infinity;
  const x=p[0]-vertices[a],y=p[1]-vertices[a+1],z=p[2]-vertices[a+2],u=(x*qx+y*qy+z*qz)/det;if(u< -1e-10||u>1+1e-10)return Infinity;
  const rx=y*uz-z*uy,ry=z*ux-x*uz,rz=x*uy-y*ux,v=(d[0]*rx+d[1]*ry+d[2]*rz)/det;if(v< -1e-10||u+v>1+1e-10)return Infinity;
  const t=(vx*rx+vy*ry+vz*rz)/det;return t>eps&&t<best?t:Infinity;
 }
 function ray(i,p,d){
  let distance=diag*1.001+eps,hit=-1,stack=[0];
  while(stack.length){const nd=nodes[stack.pop()];if(box(nd,p,d,distance)===Infinity)continue;
   if(nd.left<0){for(let j=nd.begin;j<nd.end;j++){const f=order[j];if(f===i)continue;const t=intersect(f,p,d,distance);if(t<distance){distance=t;hit=f}}}
   else{const l=box(nodes[nd.left],p,d,distance),r=box(nodes[nd.right],p,d,distance);if(l<r){if(r!==Infinity)stack.push(nd.right);if(l!==Infinity)stack.push(nd.left)}else{if(l!==Infinity)stack.push(nd.left);if(r!==Infinity)stack.push(nd.right)}}
  }
  return {distance,hit};
 }
 // Stratified area sampling. Seeded barycentric positions avoid bias toward triangle centroids, including on coarse meshes.
 const regions=regionCounter(options.part,options.loops);
 const values=[],thin=[],invalid={noHit:0,obliqueOrWrongDirection:0};
 // A grazing ray near an opening can hit the neighboring facet.
 // Flag these readings for review, without discarding any warnings.
 function sharesVertex(a,b){
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(faces[3*a+i]===faces[3*b+j])return true;
  return false;
 }
 let thinSharedVertex=0;
 let face=0,acc=areas[0],below=0,nearTarget=0;
 const comparisonTolerance=eps*8;
 const point=(f,j)=>{const u=Math.sqrt((j*.7548776662466927+.37)%1),v=(j*.5698402909980532+.17)%1;const a=faces[3*f]*3,b=faces[3*f+1]*3,c=faces[3*f+2]*3;return [0,1,2].map(k=>vertices[a+k]*(1-u)+vertices[b+k]*u*(1-v)+vertices[c+k]*u*v)};
 for(let j=0;j<requested;j++){
  const w=(j+.5)*total/requested;while(face<F-1&&(acc<w||!valid[face]))acc+=areas[++face];
  const p=point(face,j),src=normal(face),d=src.map(x=>-x),h=ray(face,p,d);
  if(h.hit<0)invalid.noHit++;
  else{
   const q=normal(h.hit),alignment=d[0]*q[0]+d[1]*q[1]+d[2]*q[2];
   if(alignment<.5)invalid.obliqueOrWrongDirection++;
   else {
    const low=h.distance<target-comparisonTolerance;
    regions?.count(p,h.distance,low,low&&sharesVertex(face,h.hit),alignment);
    values.push(h.distance);if(Math.abs(h.distance-target)<=comparisonTolerance)nearTarget++;else if(h.distance<target-comparisonTolerance){
    below++;
    const sharedVertex=sharesVertex(face,h.hit);
    if(sharedVertex)thinSharedVertex++;
    thin.push({position:p,distance:h.distance,sourceFace:face,targetFace:h.hit,alignment,sharedVertex});
   }}
  }
  if((j&127)===0)progress('沿真实三角面法线抽样壁厚',.83+.15*j/requested);
 }
 values.sort((a,b)=>a-b);thin.sort((a,b)=>a.distance-b.distance);
 const quantile=q=>values.length?values[Math.floor((values.length-1)*q)]:null;
 let selfIntersection=null;
 if(options.selfCheck){progress('检测非相邻三角面交叠',.98);selfIntersection=globalThis.PrintIntersection.scan(vertices,faces,bounds,order,nodes,eps,progress,options.pairLimit||20000000)}
 return {regions:regions?.rows,selfIntersection,method:'面积分层抽样，沿面片内向法线到最近交点；对面法线相对射线夹角 <= 60°，非全局最小壁厚',target,requested,accepted:values.length,rejected:requested-values.length,invalid,belowTarget:below,thinSharedVertex,nearTarget,comparisonTolerance,minimumSample:quantile(0),p05:quantile(.05),median:quantile(.5),p95:quantile(.95),maximumSample:quantile(1),epsilon:eps,thinSamples:thin.slice(0,160),markerLimit:160};
}
globalThis.WallAudit={measure};
})();
