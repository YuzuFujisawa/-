// Execute the same offline worker sources and transfers as the browser.
class WorkerMock{
 constructor(url){this.url=url;this.dead=false}
 async postMessage(data){
  const code=await urls.get(this.url).text();if(this.dead)return;
  const shim="const {parentPort}=require('node:worker_threads');global.self=globalThis;global.postMessage=(m,list)=>parentPort.postMessage(m,list);global.assert=require('node:assert/strict');";
  const start="new Function('module','exports','require','process',"+JSON.stringify(code)+")();parentPort.on('message',data=>self.onmessage({data}));";
  this.worker=new NodeWorker(shim+start,{eval:true});
  this.worker.on('message',m=>this.onmessage?.({data:m}));this.worker.on('error',e=>this.onerror?.(e));this.worker.postMessage(data);
 }
 terminate(){this.dead=true;this.worker?.terminate()}
}
for(const m of html.matchAll(/<script id="([^"]+)" type="text\/plain">([\s\S]*?)<\/script>/g))$(m[1]).textContent=m[2];
