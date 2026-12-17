import assert from 'node:assert/strict';
import fs from 'node:fs';
import { inflateSync } from 'node:zlib';
const app=fs.readFileSync(new URL('app.js',import.meta.url),'utf8');
const layout=fs.readFileSync(new URL('layout.html.in',import.meta.url),'utf8');
const audit=new Function(app.slice(app.indexOf('function audit(g)'),app.indexOf('function binary(g)'))+';return audit')();
const tetra={v:new Float32Array([0,0,0,1,0,0,0,1,0,0,0,1]),f:new Uint32Array([0,2,1,0,1,3,0,3,2,1,2,3])};
assert.equal(audit(tetra).triangles,4);
assert.throws(()=>audit({...tetra,f:new Uint32Array([...tetra.f,...tetra.f])}),/非流形/);
assert.throws(()=>audit({...tetra,f:tetra.f.slice(3)}),/网格边界/);
assert.throws(()=>audit({...tetra,f:new Uint32Array([0,2,8])}),/索引/);
assert.throws(()=>audit({...tetra,v:new Float32Array([NaN,...tetra.v.slice(1)])}),/无效/);
const previewDpr=new Function('mobilePreview','devicePixelRatio',app.slice(app.indexOf('function previewDpr'),app.indexOf('rend.setPixelRatio(previewDpr'))+';return previewDpr') ;
assert.equal(previewDpr(true,3)(390,600),1.5);
assert.ok(previewDpr(true,3)(800,1000)<1);
assert.equal(previewDpr(false,1)(1024,768),1);
const start=layout.indexOf('const D={"nv"')+8,end=layout.indexOf(';\n</script>',start);
const D=JSON.parse(layout.slice(start,end));
function dec(key,Type){const b=inflateSync(Buffer.from(D[key],'base64'));return new Type(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))}
const q=dec('q',Uint16Array),t=dec('t',Uint16Array),v=dec('p',Float32Array);
const body=new Uint32Array(q.length/4*6),ears=new Uint32Array(t.length*2);
for(let i=0,j=0;i<q.length;i+=4,j+=6)body.set([q[i],q[i+1],q[i+2],q[i],q[i+2],q[i+3]],j);
for(let i=0;i<t.length;i++){ears[i]=D.nv+t[i];ears[ears.length-1-i]=D.nv+D.ne+t[i]}
console.log('Actual embedded body:',audit({v,f:body}));
console.log('Actual embedded ears:',audit({v,f:ears}));
console.log('Split preview triangles:',(dec('f',Uint32Array).length+dec('b',Uint32Array).length+ears.length)/3);
console.log('PASS: audit regression, actual closed source surfaces, mobile pixel ratio');
