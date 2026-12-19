const pad105=$('pad105');
function read105(){
 const fit=readFit103(),text=(pad105.value??'').trim();
 if(!text)return {...fit,lining:null};
 const lining=Number(text.replace(',','.'));
 if(!/^\d+(?:[.,]\d+)?$/.test(text)||!Number.isFinite(lining)||lining<0||lining>50)
  throw Error('内衬受压厚度请填写 0–50 mm，或留空。');
 return {...fit,lining};
}
function show105(f){
 const card=document.createElement('section');
 card.className='printQA-part pos105';
 const h=document.createElement('h4');
 h.textContent='内衬定位 · 最小间距（mm）';
 card.append(h);
 const table=document.createElement('table');
 const cell=(tr,tag,text)=>{
  const el=document.createElement(tag);el.textContent=text;tr.append(el);
 };
 const header=document.createElement('tr');
 for(const label of ['头部位置','距壳',f.liningMm==null?'距目标':'扣内衬后'])cell(header,'th',label);
 table.append(header);
 for(const r of f.positions){
  const tr=document.createElement('tr'),selected=r.offsetY===f.offsetY;
  if(selected)tr.className='chosen';
  cell(tr,'td',(selected?'当前 · ':'')+fitPosition103(r.offsetY));
  const delta=r.crossings?null:f.liningMm==null?r.minimum-20:r.afterLining;
  cell(tr,'td',r.crossings?'疑穿壳':fmt(r.minimum,2));
  cell(tr,'td',r.crossings?'—':(delta>0?'+':'')+fmt(delta,2));
  if(r.crossings||r.below20||delta<0)tr.className=(tr.className||'')+' low';
  table.append(tr);
 }
 card.append(table);
 const note=document.createElement('p');
 note.textContent=(f.liningMm==null?'距目标 = 间距 − 20 mm。':'按单侧均匀受压 '+fmt(f.liningMm,2)+' mm 估算；负值表示可能挤压。')+
  '20 mm 已含内衬。橙色表示间距不足或疑穿壳。开孔盲区未验证。';
 card.append(note);list.append(card);
}
