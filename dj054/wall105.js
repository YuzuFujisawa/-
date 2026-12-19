// Probe from the hit along its own inward normal. This is deliberately
// not the reversed source ray, which would only retrace the first segment.
function review105(thin,normal,ray,locate,limit,mesh){
 const totals={opposing:0,oblique:0,paired:0,reverseLow:0,unresolved:0,shared:0};
 const regions={},examples={},picks={};
 const priority=t=>t.paired?2:t.alignment>=.95?1:0;
 for(const t of thin){
  const from=normal(t.sourceFace),to=normal(t.targetFace);
  const hit=t.position.map((x,i)=>x-from[i]*t.distance);
  const back=ray(t.targetFace,hit,to.map(x=>-x));
  const reverse=back.hit<0?null:normal(back.hit);
  const cosine=reverse&&-reverse.reduce((s,x,i)=>s+x*to[i],0);
  const usable=reverse&&cosine>=.5;
  const opposite=t.alignment>=.95;
  const paired=opposite&&usable&&cosine>=.95&&back.distance<limit;
  const zone=locate(t.position);
  t.region=zone;t.hit=hit;
  t.reverse={face:back.hit,distance:reverse?back.distance:null,alignment:cosine};
  t.paired=!!paired;
  const r=regions[zone]??={opposing:0,oblique:0,paired:0,reverseLow:0,unresolved:0,shared:0};
  for(const row of [totals,r]){
   row[opposite?'opposing':'oblique']++;
   if(t.sharedVertex)row.shared++;
   if(!usable)row.unresolved++;
   else if(back.distance<limit)row.reverseLow++;
   if(paired)row.paired++;
  }
  const key=paired?'paired':opposite?'opposing':'oblique';
  if(!examples[key]||examples[key].distance>t.distance)examples[key]=t;
  const prev=picks[zone];
  if(!prev||priority(t)>priority(prev)||(priority(t)===priority(prev)&&t.distance<prev.distance))picks[zone]=t;
 }
 const sections=Object.values(picks).sort((a,b)=>priority(b)-priority(a)||a.distance-b.distance)
  .map(t=>section105(t,mesh));
 return {totals,regions,examples,sections};
}
