/* Additive print dialog adapter. Leaves app.js model and draft state untouched. */
(() => {
'use strict';
const panel=$('printQA'),summary=$('printQA-summary'),list=$('printQA-list'),ack=$('printQA-ack'),ackRow=$('printQA-ack-row');
const exportsBox=$('printQA-exports'),reportButton=$('printQA-report');
let current=null,meshOutput=null,modelState=null,report=null;
const canExport=()=>!working4&&current&&!current.blocked&&meshOutput&&(!current.warning||ack.checked);
function syncExports(){
 const ready=!!canExport();
 exportsBox.hidden=!ready;$('get4').hidden=!ready;
 for(const b of exportsBox.children)b.disabled=!ready;
 reportButton.hidden=!report;reportButton.disabled=working4;
}
const fmt=(n,d=3)=>Number.isFinite(n)?n.toFixed(d):'—';
function reset(){current=null;meshOutput=null;modelState=null;report=null;zip4=null;panel.hidden=true;summary.textContent='';list.replaceChildren();exportsBox.replaceChildren();ack.checked=false;ackRow.hidden=true;syncExports();}
function reportFor(status,result,error=''){
 return {format:'Mogusha STL Print Preflight',version:9,build:'9.2',createdAt:new Date().toISOString(),units:'mm',status,notice:'Geometry checks only; wall sampling is not a global minimum; no physical print or fit certification.',error:error||null,settings:{insertBack:!!$('printQA-insert').checked,shellTarget:3,samplesPerPart:8000},results:result||null};
}
function setupExports(out,s){
 meshOutput=out;modelState=s;exportsBox.replaceChildren();
 for(const key of Object.keys(PrintPreflight.LABELS)){
  const g=out[key];if(!g)continue;
  const b=document.createElement('button');b.type='button';b.className='printQA-download';
  const fileSize=(84+50*g.f.length/3)/1048576;
  b.textContent='下载 '+PrintPreflight.LABELS[key]+' STL · '+fileSize.toFixed(2)+' MiB';
  b.onclick=()=>{if(!canExport())return;try{download('DJ054-'+key+'.stl',binary(meshOutput[key]))}catch(e){$('msg4').textContent='STL 保存失败 · '+(e.message||String(e))}};
  exportsBox.append(b);
 }
}
function analyze(g,key,onProgress,loops){
 const bytes=binary(g),data=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
 const source=$('printQA-worker-source').textContent+'\nself.onmessage=e=>{try{const r=STLAudit.inspect(e.data.bytes,{wall:{target:3,samples:8000,selfCheck:true,part:e.data.part,loops:e.data.loops}},phase=>self.postMessage({phase}));self.postMessage({result:r.summary})}catch(err){self.postMessage({error:err.message||String(err)})}}';
 return new Promise((resolve,reject)=>{
  let url,w,timer,done=false;
  const finish=(fn,arg)=>{if(done)return;done=true;clearTimeout(timer);if(w)w.terminate();if(url)URL.revokeObjectURL(url);fn(arg)};
  try{
   url=URL.createObjectURL(new Blob([source],{type:'application/javascript'}));w=new Worker(url);
   timer=setTimeout(()=>finish(reject,Error('设备检测超时，未生成可信结果；可在电脑上重试')),60000);
   w.onmessage=e=>{const m=e.data;if(m.phase)onProgress(m.phase);else if(m.error)finish(reject,Error(m.error));else if(m.result)finish(resolve,m.result)};
   w.onerror=()=>finish(reject,Error('本地检测线程异常，可能是设备内存限制；未完成质检'));
   w.postMessage({bytes:data,part:key,loops:key==="front"?loops:undefined},[data]);
  }catch(e){finish(reject,Error('无法启动本地质检线程：'+e.message))}
 });
}
function row(title,lines,style){
 const card=document.createElement('section');card.className='printQA-part '+style;
 const h=document.createElement('h4');h.textContent=title;card.append(h);
 for(const text of lines){const p=document.createElement('p');p.textContent=text;card.append(p)}
 list.append(card);
}
function show(result){
 current=result;panel.hidden=false;list.replaceChildren();ack.checked=false;ackRow.hidden=result.blocked||!result.warning;
 summary.textContent=result.blocked?'发现阻止导出的异常或检查未完成':result.warning?'基础检查无阻止项；壁厚抽样需复核':'已完成基础几何预检 · 非打印认证';
 summary.className=result.blocked?'printQA-bad':result.warning?'printQA-warn':'printQA-good';
 for(const [key,p] of Object.entries(result.parts)){
  const s=p.result,w=s.wall,x=s.selfIntersection;let lines=[
   '三角面 '+s.triangles.toLocaleString('zh-CN')+' · 非流形 '+s.edges.nonManifold+' · 边界 '+s.edges.boundary+' · 组件 '+s.components.count,
   '尺寸 XYZ '+s.bounds.dimensions.map(n=>fmt(n,2)).join(' × ')+' mm · STL '+(s.byteLength/1048576).toFixed(2)+' MiB',
   '非相邻面交叠 '+x.potentialPairs+(x.complete?'（检测范围内）':'（检查未完成）'),
   '壁厚中位数 '+fmt(w.median)+' mm · 第5百分位 '+fmt(w.p05)+' mm · 有效 '+w.accepted+'/'+w.requested
  ];
  if(p.shell)lines.push('低于 3 mm 目标 '+w.belowTarget+' 点 · 数值临界 '+w.nearTarget+' 点 · 未接受 '+w.rejected+' 点');
  else lines.push('口腔仅显示参考读数，不应用头壳 3 mm 阈值。');
  if(p.shell&&w.regions){
   lines.push('分区复核 · 低于目标 / 有效抽样。近正对指两面法线反向偏差约 18° 以内，其余低读数仍需检查。');
   for(const [name,r] of Object.entries(w.regions)){
    lines.push(name+'　'+(r.accepted?r.below+' / '+r.accepted+'　近正对 '+r.opposing+'　共顶点 '+r.shared:'无有效样本'));
   }
  }
  if(p.shell&&w.thinSharedVertex)lines.push('低读数中有 '+w.thinSharedVertex+' 点命中共顶点面，可能受边缘影响，已保留警告。');
  if(p.shell&&w.thinSamples?.[0]?.sharedVertex)lines.push('最低读数命中了共顶点面，请结合截面复核。');
  lines.push('抽样极小读数 '+fmt(w.minimumSample,4)+' mm（开口、接缝等位置须复核）');
  row(PrintPreflight.LABELS[key],lines,p.blocked?'bad':p.warning?'warn':'good');
 }
 row('实体装配',result.assembly.pairs.map(p=>PrintPreflight.LABELS[p.a]+' / '+PrintPreflight.LABELS[p.b]+' · '+(p.ok?'未发现超阈值实体干涉':'实体干涉或计算异常')+' · '+fmt(p.volume,6)+' mm³'),result.assembly.ok?'good':'bad');
}
const originalSee4=see4;see4=function(){reset();return originalSee4()};
$('printQA-insert').onchange=$('printQA-chin').onchange=$('printQA-nose').onchange=$('printQA-smooth').onchange=()=>{if($('run4').disabled){see4();return}reset();clear4();$('msg4').textContent='打印设置已改变，请重新生成并质检 STL。'};
ack.onchange=syncExports;
reportButton.onclick=()=>{if(working4||!report)return;try{download('DJ054-print-qa.json',JSON.stringify(report,null,2))}catch(e){$('msg4').textContent='报告保存失败 · '+(e.message||String(e))}};
$('get4').onclick=()=>{
 if(!canExport())return;
 try{if(!zip4)zip4=fullFiles04(modelState,meshOutput);download('DJ054-fit.zip',zip4)}
 catch(e){zip4=null;$('msg4').textContent='ZIP 保存失败 · 可尝试分别保存 STL：'+(e.message||String(e)).slice(0,100)}
};
$('run4').onclick=async()=>{
 if(working4||$('run4').disabled)return;working4=true;clear4();reset();const msg=$('msg4'),controls=[...$('whole').querySelectorAll('button,input')];controls.forEach(e=>e.disabled=true);
 let success=false;
 try{
  const next=()=>new Promise(r=>setTimeout(r,25));msg.textContent='加载离线运算库…';await next();
  let K=await solidKernel04(),s=clean(state);updateMesh(s);
  msg.textContent='生成真实前后壳 · 请保持页面打开…';await next();
  // Existing original strict model validation remains intact.
  const out=headBuild(K,s,()=>{},$('printQA-smooth').checked,$('printQA-nose').checked,$('printQA-chin').checked,$('printQA-insert').checked);
  msg.textContent='开始独立几何预检…';await next();
  const result=await PrintPreflight.run(K,out,(g,key,progress)=>analyze(g,key,progress,out.qaLoops),phase=>{msg.textContent=phase});
  const groove=(out.log||[]).filter(r=>r[0].startsWith('浅嘴线 '));
  result.grooveSegments=groove.map(r=>Number(r[0].split(' ')[1]));
  result.smoothing=out.smoothing||null;
  result.nose=out.nose||null;
  result.chin=out.chin||null;
  result.insertBack=out.insertStats||null;
  if(result.insertBack)result.warning=true;
  result.eyeWeld=out.eyeWeld||null;
  result.socketWeld=out.socketWeld||null;
  result.viewport=out.viewport||null;
  if(result.nose?.after.below)result.warning=true;
  show(result);
  if(result.viewport){const v=result.viewport;row('眉部视窗',[v.style==='B'?'B 型平底圆弧 · 内侧扩口 '+fmt(v.flare,2)+' mm/边':'旧草稿椭圆直通孔','中心间距 '+fmt(v.params[0],1)+' mm · 含扩口投影净距 '+fmt(v.projectedGap,2)+' mm','投影净距不是实际视野或全局壁厚，仍需试配。'],'good')}
  if(result.eyeWeld)row('眼眶微小边修复',['已合并一条极短边，位移 '+fmt(result.eyeWeld.shift,7)+' mm。已对修复后的网格重新预检。'],'warn');
  if(result.socketWeld)row('口腔台阶微边修复',['合并一条极短边，位移 '+fmt(result.socketWeld.shift,8)+' mm，已重新预检。'],'warn');
  if(result.insertBack){
   const b=result.insertBack;
   row('口腔背面局部补厚',['移动 '+b.moved+' 个顶点，最大位移 '+fmt(b.maxShift)+' mm。','局部净空会减少，请试装并复查壁厚。'],'warn');
  }
  if(result.chin){
   const c=result.chin;
   row('下巴内壁与口腔台阶',[
    '下巴内壁最大位移 '+fmt(c.maxShift)+' mm，前后方向最大分量 '+fmt(c.maxY)+' mm。',
    ...(c.rimWidth?['台阶外圈设计宽 '+fmt(c.rimWidth,2)+' mm，实际厚度以截面为准。']:[]),
    '补厚会减少局部净空，请核对佩戴与内衬。'
   ],'warn');
  }else row('下巴补厚已关闭',['沿用 V9 下巴内壁与原台阶，请复核下颌薄壁。'],'warn');
  if(result.nose){
   const {before,after,maxShift,samples}=result.nose;
   row('鼻部内壁补厚',[
    ...(result.nose.initial?['沿嘴缘复查后，低于目标的点数从 '+result.nose.initial.below+' 变为 '+after.below+'。']:[]),
    '开孔前局部抽样 '+samples+' 点 · 最小间距 '+fmt(before.min)+' → '+fmt(after.min)+' mm',
    '低于 3 mm 的读数 '+before.below+' → '+after.below+' 点',
    '内壁向佩戴者方向最多移动 '+fmt(maxShift)+' mm。请试配鼻部和内衬，实际出件仍需复核。'
   ],after.below?'warn':'good');
  }else row('鼻部补厚已关闭',['保留原内壁，请复核鼻下厚度。'],'warn');
  if(out.smoothing)row('鼻部与脸颊光顺',['细分 '+out.smoothing.quads+' 个四边面 · 新增点相对原三角面的最大插值位移 '+fmt(out.smoothing.maxOffset)+' mm'],'good');
  else row('光顺已关闭',['使用原始外表面网格。'],'good');
  if(groove.length>1)row('嘴线局部重采样',['检测到极小三角面，已重算嘴线并重新检查。采样段数 '+result.grooveSegments.join(' → ')+'。'],'good');
  report=reportFor(result.blocked?'blocked':result.warning?'review-required':'preflight-completed',result);
  if(result.blocked){msg.textContent='几何预检阻止导出 · 先修复或重新检测';return}
  setupExports(out,s);$('get4').textContent='下载全部试件 ZIP（含 STL）';
  msg.textContent=result.warning?'壁厚抽样存在待复核读数；确认后可保存几何试件。':'几何预检完成 · 仍需切片及实际试配';
  success=true;
 }catch(e){zip4=null;meshOutput=null;report=reportFor('incomplete',current,e.message||String(e));$('get4').hidden=true;msg.textContent='生成或预检中止 · '+(e.message||String(e)).slice(0,180);if(!current){summary.textContent='未完成质检，不提供合格结论。';summary.className='printQA-bad';panel.hidden=false;}}
 finally{working4=false;controls.forEach(e=>e.disabled=false);if(!success)meshOutput=null;syncExports();
  // Avoid leaving a phone scrolled past the verdict when the report grows.
  if($('whole').open)msg.scrollIntoView({block:'start'});
 }
};
})();
