// Model-space section rings. The two explicit diameters replace the circumference model.
function rings103({width,length,dy}){
 const rings=[],samples=[];
 for(const ratio of width?[null]:[.75,.80,.85]){
  let a=width/2,b=length/2;
  if(ratio){
   let perimeter=0;
   for(let i=0;i<720;i++){
    const u=i*Math.PI/360,t=(i+1)*Math.PI/360;
    perimeter+=Math.hypot(ratio*(Math.cos(t)-Math.cos(u)),Math.sin(t)-Math.sin(u));
   }
   b=580/perimeter;a=b*ratio;
  }
  for(const z of [-20,0,20]){
   const origin=[0,20+dy,z];
   rings.push({width:a*2,length:b*2,ratio,z,origin});
   for(let i=0;i<720;i++){
    const theta=i*Math.PI/360;
    samples.push({origin,p:[a*Math.cos(theta),origin[1]+b*Math.sin(theta),z]});
   }
  }
 }
 return {rings,samples};
}
function clearance103(parts,settings){
 const {rings,samples}=rings103(settings),target=20;
 const data=Object.entries(parts).map(([key,part])=>{
  const wall=part.result.wall,hits=wall.fitSamples;
  if(hits?.length!==samples.length*5)throw Error('缺少截圈检测数据');
  delete wall.fitSamples;
  return {key,hits};
 });
 let crossings=0,misses=0,below20=0,worst=null;
 const sectors=[Infinity,Infinity,Infinity,Infinity];
 for(const [j,ring] of rings.entries()){
  let nearest=null;
  ring.below20=ring.crossings=ring.misses=0;
  ring.sectors=[Infinity,Infinity,Infinity,Infinity];
  for(let i=0;i<720;i++){
   const n=j*720+i,k=n*5,{p,origin}=samples[n];
   let distance=Infinity,part,q,entry=Infinity;
   for(const {key,hits} of data){
    if(hits[k]<distance){
     distance=hits[k];part=key;
     q=[hits[k+1],hits[k+2],hits[k+3]];
    }
    entry=Math.min(entry,hits[k+4]);
   }
   if(!Number.isFinite(distance)||Number.isNaN(entry))throw Error('截圈读数异常');
   if(entry===Infinity){ring.misses++;misses++}
   else if(entry<=Math.hypot(p[0],p[1]-origin[1])+1e-6){ring.crossings++;crossings++}
   if(distance<target){ring.below20++;below20++}
   const sector=Math.floor((i+90)/180)%4;
   sectors[sector]=Math.min(sectors[sector],distance);
   ring.sectors[sector]=Math.min(ring.sectors[sector],distance);
   if(!nearest||distance<nearest.distance)nearest={distance,part,point:p,nearest:q,sector};
  }
  Object.assign(ring,nearest);
  if(!worst||ring.distance<worst.distance)worst=ring;
 }
 return {mode:settings.width?'diameters':'580mm-simulation',offsetY:settings.dy,
  targetIncludingLining:target,points:samples.length,sectors,sectorOrder:['+X','rear','-X','front'],
  below20,misses,crossings,worst,rings,
  notice:'Unsigned sampled distances only. Radial misses are unverified; crossings invalidate clearance. No fit certification.'};
}
