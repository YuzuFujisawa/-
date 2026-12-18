// A flared entrance on the underside only. Keep the 144-sided inner
// opening and the seam cutters unchanged. Query the deformed outer mesh.
function neckEntry101(surface,inside){
 const N=144,ring=Array.from({length:N},(_,i)=>{
  const t=2*Math.PI*i/N;
  return [79*Math.cos(t),36+85*Math.sin(t)];
 });
 // Rotate coordinates so portSurface samples minimum Z in the XY plane.
 function project({v:a,f}){
  const w=new Float32Array(a.length);
  for(let i=0;i<a.length;i+=3){w[i]=a[i];w[i+1]=a[i+2];w[i+2]=-a[i+1]}
  const query=portSurface(w,f,ring);
  return (x,y)=>{
   try{return query(x,y)}
   catch{throw Error('无法定位颈口，关闭颈口倒角后请重新预检')}
  };
 }
 const bottom=project(surface),ceiling=project(inside);
 const h=ring.map(([x,y])=>{
  const z=bottom(x,y),u=clamp((Math.abs(x)/79-.66)/.20,0,1);
  if(z>=-73||z<=-202)throw Error('颈口底面超出倒角范围，请关闭倒角并复查');
  // Fade into the original vertical cut near the chin and at the back.
  // Leave an axial land of 3 mm plus a sampling margin. Move the
  // transition down in thin regions, never move the inner surface.
  return Math.min(z-3*(1-u*u*(3-2*u)),ceiling(x,y)-3.25-1.4);
 });
 const v=[],f=[],profile=[[1.22,-210],[1.22,-.6],[.18,.70],[0,1.4],[0,-71]];
 profile.forEach(([dr,dz],k)=>{
  const scale=1+dr/79;
  ring.forEach(([x,y],i)=>{
   v.push(x*scale,36+(y-36)*scale,k===0||k===profile.length-1?dz:h[i]+dz);
   if(k){
    const a=(k-1)*N+i,b=(k-1)*N+(i+1)%N;
    f.push(a,b,b+N,a,b+N,a+N);
   }
  });
 });
 const end=N*(profile.length-1);
 for(let i=1;i<N-1;i++)f.push(0,i+1,i,end,end+i,end+i+1);
 return {v:Float32Array.from(v),f:Uint32Array.from(f)};
}
