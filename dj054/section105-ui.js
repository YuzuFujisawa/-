function diagram105(section){
 const d=section.distance/2;
 const path=section.segments.map(([x,y,a,b])=>'M'+x+','+y+'L'+a+','+b).join('');
 return '<svg viewBox="-6 -4 12 8" role="img" aria-label="STL 局部截面，橙线为测量路径">'+
  '<path d="'+path+'" stroke="#acf2e3" stroke-width=".055" fill="none" stroke-linecap="round"/>'+
  '<path d="M'+(-d)+' 0H'+d+'" stroke="#ffaf68" stroke-width=".09"/>'+
  '<circle cx="'+(-d)+'" cy="0" r=".095" fill="#fff"/><circle cx="'+d+'" cy="0" r=".075" fill="#ffaf68"/>'+
  '<path d="M-5.4 3.2v.2h1v-.2" fill="none" stroke="#fff" stroke-width=".045"/>'+
  '<text x="-4.15" y="3.55" font-size=".5" fill="#fff">1 mm</text></svg>';
}
function sections105(card,sections){
 if(!sections.length)return;
 const group=document.createElement('details'),heading=document.createElement('summary');
 group.className='s105';heading.textContent='查看局部截面 · '+sections.length+' 处';
 group.append(heading);
 const intro=document.createElement('p');
 intro.textContent='青线为 STL 截面，白点为起点，橙线为短读数。每区优先展示双向近正对、近正对、斜向中的最短一条。';
 group.append(intro);
 for(const t of sections){
  const label=document.createElement('p'),chart=document.createElement('div');
  const kind=t.paired?'双向近正对':t.alignment>=.95?'近正对':'斜向';
  label.textContent=t.region+' · '+kind+' '+fmt(t.distance,3)+' mm';
  chart.innerHTML=diagram105(t);
  group.append(label,chart);
 }
 card.append(group);
}
