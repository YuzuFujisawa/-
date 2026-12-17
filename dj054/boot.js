/* Staged, offline startup. A view is ready only after its first real draw. */
(() => {
'use strict';
const started=performance.now(),timings={};
let ready=false,failed=false,slowTimer=0,current='';
const el=id=>document.getElementById(id);
function status(text,showRetry=false){
 const box=el('studioBoot'),msg=el('studioBootMessage'),retry=el('studioBootRetry');
 if(!box||!msg||!retry)return;
 box.hidden=false;msg.textContent=text;retry.hidden=!showRetry;
}
function stage(name){
 if(failed||ready)return;
 current=name;timings[name]=Math.round(performance.now()-started);
 status(name);
}
function fail(message){
 failed=true;ready=false;clearTimeout(slowTimer);
 status('载入异常 · '+String(message||'未知错误').slice(0,180)+'。请在完整浏览器中重新打开。',true);
}
function frame(){
 if(ready||failed)return;
 ready=true;clearTimeout(slowTimer);
 timings.firstFrame=Math.round(performance.now()-started);
 el('studioBoot').hidden=true;el('note').hidden=true;
 if(el('panel'))el('panel').inert=false;
}
function contextLost(){
 ready=false;failed=true;clearTimeout(slowTimer);
 status('3D 图形环境已中断。可关闭其他页面后重试。',true);
}
function contextRestored(){
 failed=false;ready=false;stage('正在恢复 3D 画面…');
}
window.studioBoot={stage,frame,fail,contextLost,contextRestored,timings,get ready(){return ready}};
window.addEventListener('error',e=>{
 if(!ready&&!failed)fail(e.message||'网页脚本加载失败');
});
window.addEventListener('unhandledrejection',e=>{
 if(!ready&&!failed)fail(e.reason?.message||String(e.reason||'初始化失败'));
});
function run(id){
 const src=el(id);
 if(!src||!src.textContent)throw Error('网页数据不完整 ('+id+')');
 const s=document.createElement('script');
 s.textContent=src.textContent;
 document.head.appendChild(s);s.remove();
 if(failed)throw Error('初始化已中止');
 src.remove();
}
const pause=()=>new Promise(resolve=>setTimeout(resolve,0));
async function start(){
 if(el('panel'))el('panel').inert=true;
 el('studioBootRetry').onclick=()=>location.reload();
 slowTimer=setTimeout(()=>{if(!ready&&!failed)status('载入时间较长 · '+current+'。如果持续没有画面，请重新打开。',true)},12000);
 try{
  stage('正在载入 3D 显示库…');await pause();
  run('studio-three');run('studio-compress');
  if(typeof THREE==='undefined'||typeof fflate==='undefined')throw Error('3D 库未能初始化');
  stage('正在读取母模数据…');await pause();
  run('studio-model-data');
  if(typeof D==='undefined'||!D.nv)throw Error('母模数据缺失');
  stage('正在初始化母模…');await pause();
  run('studio-app');run('studio-ui-script');run('studio-print-core');run('studio-print-ui');
  stage('正在绘制首个 3D 画面…');
 }catch(error){if(!failed)fail(error.message)}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
else start();
})();
