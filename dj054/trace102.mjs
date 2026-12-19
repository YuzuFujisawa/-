// Run against a staged V10.1 build. Observe Manifold outputs before STL serialization.
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const root=path.resolve(process.argv[2],'dj054');
globalThis.location={href:pathToFileURL(root+'/app.js').href};
const require=createRequire(import.meta.url);
const {inflateSync}=require('node:zlib');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replaceAll('\r\n','\n');
const runner=read('closed-check.mjs');
const init=runner.slice(runner.indexOf('const app='),runner.indexOf('function morph('));
const records=[];
function observe(g,name){
 if(!['壳体','前脸','并耳0','并耳1','前穿带孔','眼眶','视窗','后壳'].includes(name))return;
 const {vertProperties:v,triVerts:f}=g.getMesh();
 const ids=[],words=new Uint32Array(v.buffer,v.byteOffset,v.length);
 for(let i=0;i<v.length;i+=3){
  if(v[i+2]<-70.99&&Math.abs(Math.hypot(v[i]/79,(v[i+1]-36)/85)-1)*79<=2)continue;
  ids[i/3]=String.fromCharCode(...new Uint16Array(words.buffer,words.byteOffset+4*i,6));
 }
 const tag=new Set();
 for(let i=0;i<f.length;i+=3){
  const a=ids[f[i]],b=ids[f[i+1]],c=ids[f[i+2]];
  if(a&&b&&c)tag.add(a<b&&a<c?a+b+c:b<c?b+c+a:c+a+b);
 }
 const prev=records[step];
 if(!second)records.push(tag);
 else {
  let removed=0,added=0;
  for(const k of prev)if(!tag.has(k))removed++;
  for(const k of tag)if(!prev.has(k))added++;
  console.log(name,{removed,added});
  records[step]=null;
 }
 step++;
}
let step=0,second=false;
globalThis.trace102=observe;
const {model,K}=await new Function('project','fs','inflateSync','return (async()=>{'+
 init.replace("project+'/app.js','utf8')","project+'/app.js','utf8').replace('log.push([name,g.numTri()', 'globalThis.trace102(g,name);log.push([name,g.numTri()')")+
 'return {model,K}})()')(root,fs,inflateSync);
for(const bevel of [false,true]){
 step=0;second=bevel;
 model.pos.set(model.base);
 model.headBuild(K,model.empty(),()=>{},true,true,true,false,true,bevel);
}
