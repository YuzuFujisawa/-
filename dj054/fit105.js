// Always include the three reference positions; preserve any custom slider value.
function positions105(settings){
 return [...new Set([-5,0,5,settings.dy])].sort((a,b)=>a-b);
}
function compare105(parts,settings){
 const rows=[];
 let selected;
 for(const dy of positions105(settings)){
  const inputs={};
  for(const [key,part] of Object.entries(parts)){
   const samples=part.result.wall.positions105?.[dy];
   if(!samples)throw Error('缺少前后位置试算数据');
   inputs[key]={result:{wall:{fitSamples:samples}}};
  }
  const f=clearance103(inputs,{...settings,dy});
  if(dy===settings.dy)selected=f;
  const {offsetY,below20,crossings,misses,sectors,worst}=f;
  const minimum=crossings?null:worst.distance;
  const afterLining=minimum===null||settings.lining==null?null:minimum-settings.lining;
  rows.push({offsetY,below20,crossings,misses,sectors,minimum,afterLining,sector:worst.sector});
 }
 for(const p of Object.values(parts))delete p.result.wall.positions105;
 selected.positions=rows;
 selected.liningMm=settings.lining??null;
 return selected;
}
