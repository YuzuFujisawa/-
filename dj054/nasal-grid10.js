 // V10: double resolution only on fully weighted nasal quads. A fine
 // edge requires two fine neighbours. A 2x2 tile next to a coarse quad
 // uses a center fan, omitting the midpoint on its coarse edge.
 const dense=new Set(),steps=new Uint8Array(selected.length);
 let fineQuads=0;
 for(let i=0;i<q.length;i+=4)if(selected[i/4]){
  const ids=q.subarray(i,i+4);
  const fine=detail&&ids.every(id=>weight[id]>.99999&&Math.abs(v[3*id])<12&&v[3*id+2]<-66&&v[3*id+2]>-96);
  steps[i/4]=fine?6:3;
  if(fine){
   fineQuads++;
   for(let j=0;j<4;j++)dense.add(key(ids[j],ids[(j+1)%4]));
  }
 }
 for(let i=0;i<q.length;i+=4)if(selected[i/4]){
  const corners=q.subarray(i,i+4),ids=stencil(corners),n=steps[i/4],S=n+1;
  const grid=new Int32Array(S*S).fill(-1),stride=N/n;
  const start=[0,n,S*S-1,S*n],step=[1,S,-1,-S];
  for(let j=0;j<4;j++){
   const a=corners[j],b=corners[(j+1)%4],k=key(a,b),reverse=key(b,a);
   grid[start[j]]=a;
   const hop=n===6&&!dense.has(reverse)?2:1;
   if(!edges.has(k)){
    const row=[];
    for(let h=hop;h<n;h+=hop){
     const p=start[j]+step[j]*h;
     row.push(point(ids,(p%S)*stride,Math.floor(p/S)*stride,!active.has(reverse)));
    }
    edges.set(k,row);edges.set(reverse,row.slice().reverse());
   }
   if(edges.get(k).length!==n/hop-1)throw Error('鼻部细分边不匹配');
   edges.get(k).forEach((id,h)=>grid[start[j]+step[j]*(h+1)*hop]=id);
  }
  for(let j=1;j<n;j++)for(let h=1;h<n;h++)grid[j*S+h]=point(ids,h*stride,j*stride);
  const quad=p=>faces.push(grid[p],grid[p+1],grid[p+S+1],grid[p],grid[p+S+1],grid[p+S]);
  if(n===3){
   for(let j=0;j<n;j++)for(let h=0;h<n;h++)quad(j*S+h);
  }else for(let j=0;j<n;j+=2)for(let h=0;h<n;h+=2){
   const p=j*S+h;
   const rim=[0,1,2,S+2,2*S+2,2*S+1,2*S,S].map(k=>grid[k+p]).filter(k=>k>=0);
   if(rim.length===8){quad(p);quad(p+1);quad(p+S);quad(p+S+1)}
   else rim.forEach((a,k)=>faces.push(grid[p+S+1],a,rim[(k+1)%rim.length]));
  }
 }
