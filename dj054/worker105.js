// Runs as a classic worker. The print kernel, assembly and audits share one job.
async function job105({data:{s,options:o,fit,wasm}}){
 const progress=phase=>{if(!phase.startsWith('['))self.postMessage({phase})};
 try{
  progress('加载离线运算库…');
  self.wasm105=wasm;
  const K=await solidKernel04();
  sculpt104(pos,s);
  const out=headBuild(K,s,progress,o.smooth,o.nose,o.chin,o.insertBack,o.detail,o.bevel,o.reduce);
  const result=await PrintPreflight.run(K,out,(g,part,tick)=>{
   const b=binary(g);
   const bytes=b.byteOffset===0&&b.byteLength===b.buffer.byteLength?b.buffer:b.slice().buffer;
   const wall={target:3,samples:8000,selfCheck:true,part,loops:part==='front'?out.qaLoops:undefined,
               fit:{...fit,compare105:true}};
   return STLAudit.inspect(bytes,{wall},tick).summary;
  },progress);
  result.fit=compare105(result.parts,fit);
  const transfer=new Set();
  for(const g of [out.front,out.back,out.insert])if(g){
   transfer.add(g.v.buffer);transfer.add(g.f.buffer);
  }
  self.postMessage({out,result},[...transfer]);
 }catch(e){self.postMessage({error:e.message||String(e)})}
}

const stop105=$('stop105');
function generate105(s,options,fit,progress){
 return new Promise((resolve,reject)=>{
  let w,url,timer,done=false;
  function finish(fn,value){
   if(done)return;
   done=true;clearTimeout(timer);w?.terminate();if(url)URL.revokeObjectURL(url);
   stop105.hidden=true;stop105.disabled=true;stop105.onclick=null;
   fn(value);
  }
  const fail=message=>finish(reject,Error(message));
  const arm=()=>{
   clearTimeout(timer);
   timer=setTimeout(()=>fail('本地计算超时，未完成质检。'),60000);
  };
  try{
   const scripts=['studio-three','studio-compress','studio-model-data','studio-print-core',
                  'printQA-worker-source','print105-model'];
   const code=scripts.map(id=>$(id).textContent).join('\n;\n');
   const blob=new Blob([code,'\n;self.onmessage=',job105.toString(),';'],{type:'application/javascript'});
   url=URL.createObjectURL(blob);w=new Worker(url);
   w.onmessage=({data:m})=>{
    if(done)return;
    if(m.phase){progress(m.phase);arm()}
    else if(m.error)fail(m.error);
    else if(m.out&&m.result)finish(resolve,m);
    else fail('未收到完整的几何检测结果。');
   };
   w.onerror=e=>fail('本地运算线程异常：'+(e.message||'设备可能内存不足'));
   w.onmessageerror=()=>fail('无法读取检测结果。');
   stop105.disabled=false;stop105.hidden=false;
   stop105.onclick=()=>fail('已取消本次运算。');
   stop105.scrollIntoView?.({block:'center'});
   arm();w.postMessage({s,options,fit,wasm:$('studio-wasm').textContent});
  }catch(e){fail('无法启动本地运算：'+e.message)}
 });
}
