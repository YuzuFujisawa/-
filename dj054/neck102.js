// Split and attach ears to the straight-neck shell as in V10. Only the
// underside patch comes from the flared solid. No tolerance weld or remesh.
function neckPatch102(base,donor){
 const v=new Float32Array(base.v.length+donor.vertProperties.length);
 const f=new Uint32Array(base.f.length+donor.triVerts.length);
 const seam=new Map();
 let n=0,m=0,removed=0,added=0;
 function append(pos,tri,patch){
  const ids=new Int32Array(pos.length/3).fill(-1),inside=new Uint8Array(ids.length);
  for(let i=0;i<ids.length;i++){
   const k=i*3;
   inside[i]=pos[k+2]<-70.99&&Math.abs(Math.hypot(pos[k]/79,(pos[k+1]-36)/85)-1)*79<=2;
  }
  // Dropped faces identify potential interface vertices. Only exact
  // matches already used by retained triangles may be reused.
  const edge=new Set();
  for(let i=0;i<tri.length;i+=3){
   const local=!!(inside[tri[i]]|inside[tri[i+1]]|inside[tri[i+2]]);
   if(local!==patch){
    if(!patch){removed++;for(let j=i;j<i+3;j++)if(!inside[tri[j]])edge.add(tri[j])}
    continue;
   }
   if(patch)added++;
   for(let j=i;j<i+3;j++){
    const a=tri[j],k=3*a;
    if(ids[a]<0){
     let h;
     if(patch&&!inside[a])h=seam.get(pos[k]+','+pos[k+1]+','+pos[k+2]);
     if(h===undefined){
      h=n/3;v[n++]=pos[k];v[n++]=pos[k+1];v[n++]=pos[k+2];
     }
     ids[a]=h;
    }
    f[m++]=ids[a];
   }
  }
  for(const a of edge)if(ids[a]>=0){
   const k=3*a,key=pos[k]+','+pos[k+1]+','+pos[k+2];
   if(seam.has(key))throw Error('颈口拼接边界有重复顶点');
   seam.set(key,ids[a]);
  }
 }
 append(base.v,base.f,false);
 append(donor.vertProperties,donor.triVerts,true);
 if(!removed||!added||!seam.size||donor.mergeFromVert?.length)throw Error('颈口拼接失败');
 return {v:v.slice(0,n),f:f.slice(0,m)};
}
