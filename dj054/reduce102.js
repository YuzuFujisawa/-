// Collapse toward existing neighbours only. Keep the original control mesh,
// all hole rims, neck, ear roots, seam and the entire insert off limits.
function reduce102(front,back,percent){
 if(![15,25,35].includes(percent))throw Error('减面档位无效');
 const before=(front.f.length+back.f.length)/3;
 let left=Math.round(before*percent/200);
 function setup(g,isFront){
  const v=g.v,N=v.length/3,lock=new Uint8Array(N);
  for(let i=0;i<N;i++){
   const x=Math.abs(v[3*i]),y=v[3*i+1],z=v[3*i+2],t=22.42-.925*z;
   const seam=(t+38.1-Math.sqrt((t-38.1)**2+102))*.5;
   const cut=Math.abs(y-seam)<6||z< -66&&Math.abs(Math.hypot(x/79,(y-36)/85)-1)<.105;
   const slot=Math.abs(y-t)<23&&z>4&&z<61;
   const vent=y>65&&Math.hypot(x-32*Math.min(2,Math.round(x/32)),z+60-35*Math.max(0,Math.min(4,Math.round((z+60)/35))))<12;
   const features=(y< -18&&z<1&&z> -79&&x<90)||(x<44&&z< -53&&y< -50);
   const ear=x>72&&y> -21&&z> -102&&z<25;
   lock[i]=cut||slot||(isFront?(features||ear):vent);
  }
  return {v,f:g.f,N,lock};
 }
 const parts=[setup(front,true),setup(back,false)];
 function candidates(p,list){
  const {v,f,N,lock}=p;
  const start=new Int32Array(N).fill(-1),next=new Int32Array(f.length);
  const norm=new Float64Array(f.length),forbid=lock.slice();
  for(let k=0;k<f.length;k+=3){
   const a=f[k]*3,b=f[k+1]*3,c=f[k+2]*3;
   const u=v[b]-v[a],w=v[b+1]-v[a+1],s=v[b+2]-v[a+2],r=v[c]-v[a],t=v[c+1]-v[a+1],h=v[c+2]-v[a+2];
   const x=w*h-s*t,y=s*r-u*h,z=u*t-w*r,d=Math.sqrt(x*x+y*y+z*z);
   norm[k]=x/d;norm[k+1]=y/d;norm[k+2]=z/d;
   const fixed=lock[a/3]||lock[b/3]||lock[c/3]||d<.03;
   for(let j=k;j<k+3;j++){
    const i=f[j];next[j]=start[i];start[i]=j;
    if(fixed)forbid[i]=1;
   }
  }
  const ring=[],fan=[];
  const cw=j=>j%3===2?j-2:j+1;
  p.start=start;p.next=next;p.busy=new Uint8Array(N);p.map=new Int32Array(N).fill(-1);
  for(let i=0;i<N;i++){
   if(forbid[i]||start[i]<0)continue;
   ring.length=fan.length=0;
   for(let j=start[i];j>=0;j=next[j]){
    fan.push(j);ring.push(f[cw(j)]);
   }
   if(ring.length<4||ring.length>10)continue;
   let best=Infinity,to=-1;
   for(const b of ring){
    if(forbid[b])continue;
    const dx=v[3*b]-v[3*i],dy=v[3*b+1]-v[3*i+1],dz=v[3*b+2]-v[3*i+2];
    const len=dx*dx+dy*dy+dz*dz;
    if(len>22)continue;
    let penalty=0,bend=0,ok=true;
    for(const j of fan){
     const k=j-j%3,a=f[cw(j)],c=f[cw(cw(j))];
     const nx=norm[k],ny=norm[k+1],nz=norm[k+2];
     penalty=Math.max(penalty,Math.abs(nx*dx+ny*dy+nz*dz));
     if(penalty>.18){ok=false;break}
     if(a===b||c===b)continue;
     const ax=v[3*a]-v[3*b],ay=v[3*a+1]-v[3*b+1],az=v[3*a+2]-v[3*b+2];
     const cx=v[3*c]-v[3*b],cy=v[3*c+1]-v[3*b+1],cz=v[3*c+2]-v[3*b+2];
     const x=ay*cz-az*cy,y=az*cx-ax*cz,z=ax*cy-ay*cx;
     const area=Math.sqrt(x*x+y*y+z*z),sum=ax*ax+ay*ay+az*az+cx*cx+cy*cy+cz*cz;
     if(area<.12*sum||sum>76){ok=false;break}
     bend=Math.max(bend,1-(x*nx+y*ny+z*nz)/area);
     if(bend>.0038){ok=false;break}
    }
    const score=penalty+8*bend+.002*len;
    if(!ok||score>=best)continue;
    let common=0;
    for(let j=start[b];j>=0;j=next[j])if(ring.includes(f[cw(j)]))common++;
    if(common!==2)continue; // link condition
    best=score;to=b;
   }
   if(to>=0)list.push({p,i,to,score:best});
  }
 }
 for(let pass=0;pass<12&&left>0;pass++){
  const list=[];
  for(const p of parts)candidates(p,list);
  list.sort((a,b)=>a.score-b.score);
  let count=0;
  for(const {p,i,to} of list){
   const {busy,map,start,next,f}=p;
   if(busy[i]||busy[to])continue;
   map[i]=to;count++;
   // An independent set: no changed triangles are evaluated with stale normals.
   busy[i]=1;
   for(let j=start[i];j>=0;j=next[j])busy[f[j%3===2?j-2:j+1]]=1;
   if(!--left)break;
  }
  if(!count)break;
  for(const p of parts){
   const {f,map}=p,out=new Uint32Array(f.length);
   let w=0;
   const id=a=>map[a]<0?a:map[a];
   for(let k=0;k<f.length;k+=3){
    const a=id(f[k]),b=id(f[k+1]),c=id(f[k+2]);
    if(a===b||a===c||b===c)continue;
    out[w++]=a;out[w++]=b;out[w++]=c;
   }
   p.f=out.slice(0,w);
  }
 }
 function pack({v,f,N}){
  const ids=new Int32Array(N).fill(-1),out=new Float32Array(v.length);
  let n=0;
  for(let k=0;k<f.length;k++){
   const i=f[k];
   if(ids[i]<0){
    ids[i]=n/3;
    out[n++]=v[3*i];out[n++]=v[3*i+1];out[n++]=v[3*i+2];
   }
   f[k]=ids[i];
  }
  const g={v:out.slice(0,n),f};
  audit(g);
  return g;
 }
 const after=(parts[0].f.length+parts[1].f.length)/3;
 return {front:pack(parts[0]),back:pack(parts[1]),stats:{percent,before,after,actual:100*(1-after/before)}};
}
