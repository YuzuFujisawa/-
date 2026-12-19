const fitWidth=$('fit103-width'),fitLength=$('fit103-length'),fitY=$('fit103-dy');
function readFit103(){
 const w=(fitWidth.value??'').trim(),l=(fitLength.value??'').trim(),dy=Number(fitY.value??0);
 if(!Number.isInteger(dy)||Math.abs(dy)>10)throw Error('前后位置应在 ±10 mm 内。');
 if(!w&&!l)return {width:null,length:null,dy};
 const number=/^\d+(?:[.,]\d+)?$/;
 const width=Number(w.replace(',','.')),length=Number(l.replace(',','.'));
 if(!number.test(w)||!number.test(l)||width<100||width>240||length<120||length>280)
  throw Error('请同时填写头宽 100–240、头长 120–280（毫米），或两项都留空使用 58 cm 模拟。');
 return {width,length,dy};
}
function fitPosition103(dy){
 return dy?(dy<0?'前移 ':'后移 ')+Math.abs(dy)+' mm':'基准';
}
function changeFit103(){
 if(working4)return;
 $('fit103-position').textContent=fitPosition103(Number(fitY.value));
 let error='';
 try{$('fit103-mode').textContent=readFit103().width?'自填尺寸':'58 cm 模拟'}
 catch(e){error=e.message;$('fit103-mode').textContent='请核对尺寸'}
 if($('run4').disabled){see4();return}
 reset();clear4();
 $('msg4').textContent=error||'试算条件已更新，请重新生成并检查 STL。';
}
fitWidth.oninput=fitLength.oninput=fitY.oninput=changeFit103;
$('fit103-default').onclick=()=>{
 fitWidth.value=fitLength.value='';fitY.value='0';changeFit103();
};
function showFit103(f){
 const r=f.worst,low=f.below20>0,mode=f.mode==='diameters'?'自填尺寸':'58 cm 模拟';
 const sector=['侧面 +X','后方','侧面 −X','前方'][r.sector];
 const lines=[mode+' · '+fitPosition103(f.offsetY)+' · 单侧目标 20 mm（含内衬）'];
 let title='佩戴试算 · 最小 '+fmt(r.distance,2)+' mm';
 if(f.crossings){
  title='佩戴试算 · 截圈可能穿壳';
  lines.push(f.crossings+' 条射线在到达截圈前已碰到实体，不能将表面距离当成净空。');
 }else{
  lines.push((low?'最小处差 '+fmt(20-r.distance,2)+' mm':'抽样未发现低于目标的点')+' · '+PrintPreflight.LABELS[r.part]+' / '+sector);
  const [a,b,c,d]=f.sectors.map(x=>fmt(x,2));
  lines.push('两侧 '+a+' / '+c+' mm · 前 '+d+' · 后 '+b+' mm');
  lines.push('最紧截圈：宽 '+fmt(r.width,1)+' × 长 '+fmt(r.length,1)+' mm，模型高度 Z = '+r.z+' mm');
  if(f.rings.length===9){
   const minima=[0,3,6].map(i=>Math.min(...f.rings.slice(i,i+3).map(t=>t.distance)));
   lines.push('从窄长到宽短，三种头型最小值：'+minima.map(x=>fmt(x,2)).join(' / ')+' mm');
  }
 }
 lines.push('三个高度共 '+f.points+' 点；'+f.misses+' 条射线未命中，开孔和接缝处需另查。');
 lines.push('椭圆截圈仅作对比，未模拟头顶、耳鼻、眼镜或穿脱过程，不能据此判断合身。');
 row(title,lines,'fit103-result '+(f.crossings?'bad':low?'warn':''));
}
