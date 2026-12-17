/* Independent, read-only STL mesh inspection. No external assets or network. */
(() => {
  'use strict';
  const MAX_TRI=1000000, MAX_BYTES=128*1024*1024, SMALL_AREA=1e-9, MAX_COORD=1e9;
  const MAX_MARKS=160;
  const fail=msg=>{throw new Error(msg)};
  const numberOK=n=>Number.isFinite(n)&&Math.abs(n)<=MAX_COORD;
  function readSTL(buffer, progress=()=>{}) {
    if(!(buffer instanceof ArrayBuffer)||buffer.byteLength<15)fail('文件太短，不是完整的 STL。');
    if(buffer.byteLength>MAX_BYTES)fail('文件超过本工具的 128 MiB 安全上限。');
    const dv=new DataView(buffer);
    const n=buffer.byteLength>=84?dv.getUint32(80,true):0;
    const hasBinary=buffer.byteLength>=84&&84+50*n===buffer.byteLength;
    if(hasBinary) {
      if(!n||n>MAX_TRI)fail('三角面数为空或超过 100 万面的安全上限。');
      let coords=new Float64Array(n*9);
      for(let i=0;i<n;i++){
        const off=84+50*i+12;
        for(let j=0;j<9;j++) coords[9*i+j]=dv.getFloat32(off+4*j,true);
        if((i&65535)===0)progress('读取二进制 STL',i/n*.18);
      }
      return {format:'binary',coords,triangles:n};
    }
    let bytes=new Uint8Array(buffer);
    const prefix=new TextDecoder().decode(bytes.subarray(0,Math.min(1024,bytes.length))).replace(/^\uFEFF/,'');
    if(!/^\s*solid\b/i.test(prefix))fail('二进制 STL 文件长度或面数不匹配（可能截断），且不是 ASCII STL。');
    const data=new TextDecoder('utf-8',{fatal:true}).decode(bytes).replace(/^\uFEFF/,'');
    const header=/^\s*solid(?:[ \t][^\r\n]*)?(?:\r?\n|\r)/i.exec(data);
    if(!header)fail('ASCII STL 缺少合法的 solid 行。');
    const end=/^\s*endsolid(?:[ \t][^\r\n]*)?\s*$/im;
    const num='([-+]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][-+]?\\d+)?)';
    const triple=num+'\\s+'+num+'\\s+'+num;
    const facet=new RegExp('\\s*facet\\s+normal\\s+'+triple+'\\s+outer\\s+loop\\s+vertex\\s+'+triple+'\\s+vertex\\s+'+triple+'\\s+vertex\\s+'+triple+'\\s+endloop\\s+endfacet','iy');
    let offset=header[0].length,count=0,arr=new Float64Array(9*4096);
    while(offset<data.length){
      const restStart=data.slice(offset,offset+128);
      if(/^\s*endsolid\b/i.test(restStart))break;
      facet.lastIndex=offset;const m=facet.exec(data);
      if(!m)fail('ASCII STL 面片语法无效或截断（面片 '+(count+1)+'）。');
      if(count===MAX_TRI)fail('ASCII STL 超过 100 万面的安全上限。');
      if(count*9===arr.length){let next=new Float64Array(Math.min(MAX_TRI*9,arr.length*2));next.set(arr);arr=next}
      for(let j=0;j<9;j++)arr[count*9+j]=Number(m[j+4]);
      count++;offset=facet.lastIndex;
      if((count&32767)===0)progress('读取 ASCII STL',.18*offset/data.length);
    }
    if(!count||!end.test(data.slice(offset))||!/^\s*endsolid(?:[ \t][^\r\n]*)?\s*$/i.test(data.slice(offset)))fail('ASCII STL 无有效三角面或缺少完整的 endsolid。');
    return {format:'ascii',coords:arr.subarray(0,count*9),triangles:count};
  }
  function inspect(buffer, opts={}, progress=()=>{}) {
    const mesh=readSTL(buffer,progress),F=mesh.triangles,coords=mesh.coords;
    const vertices=new Float64Array(F*9),faces=new Uint32Array(F*3);
    const valid=new Uint8Array(F),map=new Map();
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    let V=0,area=0,volume6=0,volumeComp=0,zeroArea=0,smallArea=0;
    const marks={degenerate:[],tiny:[],duplicate:[],boundary:[],nonManifold:[],winding:[]};
    const mark=(type,p)=>{if(marks[type].length<MAX_MARKS)marks[type].push(p)};
    const xyz=id=>[vertices[3*id],vertices[3*id+1],vertices[3*id+2]];
    const midpoint=(a,b)=>[0,1,2].map(k=>(vertices[3*a+k]+vertices[3*b+k])/2);
    function center(a,b,c){return [0,1,2].map(k=>(vertices[3*a+k]+vertices[3*b+k]+vertices[3*c+k])/3)}
    for(let i=0;i<F;i++) {
      for(let j=0;j<3;j++){
        const a=9*i+3*j,x=coords[a],y=coords[a+1],z=coords[a+2];
        if(!numberOK(x)||!numberOK(y)||!numberOK(z))fail('第 '+(i+1)+' 个面存在非有限坐标或超过支持坐标范围（±1e9 文件单位）。未生成合格结果。');
        for(let k=0;k<3;k++){const value=coords[a+k];lo[k]=Math.min(lo[k],value);hi[k]=Math.max(hi[k],value)}
        const key=x+','+y+','+z; // Exact numeric coordinate equality; no tolerance welding or repair.
        let id=map.get(key);
        if(id===undefined){id=V++;map.set(key,id);vertices[3*id]=x;vertices[3*id+1]=y;vertices[3*id+2]=z}
        faces[i*3+j]=id;
      }
      const a=faces[i*3],b=faces[i*3+1],c=faces[i*3+2],A=a*3,B=b*3,C=c*3;
      const ux=vertices[B]-vertices[A],uy=vertices[B+1]-vertices[A+1],uz=vertices[B+2]-vertices[A+2];
      const vx=vertices[C]-vertices[A],vy=vertices[C+1]-vertices[A+1],vz=vertices[C+2]-vertices[A+2];
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      const ta=Math.hypot(nx,ny,nz)/2;
      if(a===b||b===c||c===a||ta===0){zeroArea++;mark('degenerate',center(a,b,c))}
      else{
        valid[i]=1;area+=ta;
        if(ta<SMALL_AREA){smallArea++;mark('tiny',center(a,b,c))}
        // Translation-invariant reference for closed oriented surfaces; compensated total.
        const term=(vertices[A]-vertices[0])*nx+(vertices[A+1]-vertices[1])*ny+(vertices[A+2]-vertices[2])*nz;
        const delta=term-volumeComp, next=volume6+delta;volumeComp=(next-volume6)-delta;volume6=next;
      }
      if((i&16383)===0)progress('精确焊接坐标与检测退化面',.18+i/F*.28);
    }
    map.clear(); // release string map before allocating edge arrays
    const validCount=F-zeroArea;
    if(!validCount)fail('没有可用于拓扑检测的有效三角面。');
    // Sort normalized face triplets, including degenerate triangles, to count extra duplicate occurrences.
    progress('查找重复三角面',.46);
    const faceKeys=new Uint32Array(F*3),faceOrder=new Uint32Array(F);
    for(let i=0;i<F;i++){const a=faces[3*i],b=faces[3*i+1],c=faces[3*i+2],mn=Math.min(a,b,c),mx=Math.max(a,b,c);faceKeys[3*i]=mn;faceKeys[3*i+1]=a+b+c-mn-mx;faceKeys[3*i+2]=mx;faceOrder[i]=i}
    const cmpFace=(a,b)=>faceKeys[a*3]-faceKeys[b*3]||faceKeys[a*3+1]-faceKeys[b*3+1]||faceKeys[a*3+2]-faceKeys[b*3+2];
    faceOrder.sort(cmpFace);let duplicate=0;
    for(let i=1;i<F;i++)if(cmpFace(faceOrder[i-1],faceOrder[i])===0){duplicate++;const f=faceOrder[i]*3;mark('duplicate',center(faces[f],faces[f+1],faces[f+2]))}
    // Pack an undirected edge and orientation bit into an exact JS integer.
    // Sort IDs separately so adjacency still has the incident triangle identity.
    if(2*V*V>=Number.MAX_SAFE_INTEGER)fail('顶点数超出边索引安全整数范围。');
    progress('构建真实网格边与连接图',.58);
    const edgeKeys=new Float64Array(F*3),edgeOrder=new Uint32Array(validCount*3);
    let e=0;
    for(let i=0;i<F;i++)if(valid[i])for(let j=0;j<3;j++){
      const l=faces[3*i+j],r=faces[3*i+(j+1)%3],k=3*i+j;
      edgeKeys[k]=2*(Math.min(l,r)*V+Math.max(l,r))+(l>r?1:0);edgeOrder[e++]=k;
    }
    edgeOrder.sort((a,b)=>edgeKeys[a]-edgeKeys[b]);
    const parent=new Uint32Array(F),rank=new Uint8Array(F);
    for(let i=0;i<F;i++)parent[i]=i;
    function root(a){while(parent[a]!==a){parent[a]=parent[parent[a]];a=parent[a]}return a}
    function join(a,b){a=root(a);b=root(b);if(a===b)return;if(rank[a]<rank[b]){let t=a;a=b;b=t}parent[b]=a;if(rank[a]===rank[b])rank[a]++}
    let boundary=0,nonManifold=0,winding=0,uniqueEdges=0,manifoldEdges=0;
    for(let i=0;i<edgeOrder.length;){
      const key=Math.floor(edgeKeys[edgeOrder[i]]/2);let end=i+1,ones=edgeKeys[edgeOrder[i]]%2;
      while(end<edgeOrder.length&&Math.floor(edgeKeys[edgeOrder[end]]/2)===key){ones+=edgeKeys[edgeOrder[end]]%2;end++}
      const count=end-i;uniqueEdges++;
      const a=Math.floor(key/V),b=key-a*V;
      if(count===1){boundary++;mark('boundary',midpoint(a,b))}
      else if(count>2){nonManifold++;mark('nonManifold',midpoint(a,b))}
      else if(ones!==1){winding++;mark('winding',midpoint(a,b))}
      else manifoldEdges++;
      for(let j=i+1;j<end;j++)join(Math.floor(edgeOrder[i]/3),Math.floor(edgeOrder[j]/3));
      i=end;
    }
    progress('统计连通组件与外部尺寸',.72);
    const sizes=new Map(),volumeByRoot=new Map();
    for(let i=0;i<F;i++)if(valid[i]){
      const r=root(i);sizes.set(r,(sizes.get(r)||0)+1);
      const a=faces[i*3]*3,b=faces[i*3+1]*3,c=faces[i*3+2]*3;
      const x=vertices[b]-vertices[a],y=vertices[b+1]-vertices[a+1],z=vertices[b+2]-vertices[a+2];
      const u=vertices[c]-vertices[a],t=vertices[c+1]-vertices[a+1],w=vertices[c+2]-vertices[a+2];
      const vv=(vertices[a]-vertices[0])*(y*w-z*t)+(vertices[a+1]-vertices[1])*(z*u-x*w)+(vertices[a+2]-vertices[2])*(x*t-y*u);
      volumeByRoot.set(r,(volumeByRoot.get(r)||0)+vv/6);
    }
    const closedOriented=!zeroArea&&!duplicate&&!boundary&&!nonManifold&&!winding;
    const components=[...sizes.entries()].sort((a,b)=>b[1]-a[1]);
    // Component orientation is ambiguous for nested voids. Never certify it as correct.
    const negativeComponents=closedOriented?[...volumeByRoot.values()].filter(x=>x<0).length:null;
    const dimensions=hi.map((x,k)=>x-lo[k]);
    const summary={version:'1.1',format:mesh.format,units:'STL 无单位；若源文件以 mm 建模，尺寸对应 mm',
      byteLength:buffer.byteLength,triangles:F,validTriangles:validCount,uniqueVertices:V,
      bounds:{min:lo,max:hi,dimensions},surfaceArea:area,
      signedVolume:closedOriented?volume6/6:null,negativeComponents,
      edges:{unique:uniqueEdges,manifoldOpposite:manifoldEdges,boundary,nonManifold,winding},
      faces:{zeroArea,nearDegenerate:smallArea,nearDegenerateThreshold:SMALL_AREA,duplicates:duplicate},
      components:{count:components.length,largestFaces:components[0][1],top:components.slice(0,12).map(([r,count])=>({faces:count,signedVolume:closedOriented?volumeByRoot.get(r):null})),basis:'使用共享边连接的非零面积三角面；零面积面不参加拓扑'},
      markers:marks,markerLimitPerType:MAX_MARKS,
      checks:{vertexWelding:'exact',closedOrientedEdges:closedOriented,selfIntersection:'not-tested',vertexManifold:'not-tested',minimumWall:'not-tested',assembly:'not-tested',wearClearance:'not-tested'}};
    if(opts.wall){
      summary.wall=globalThis.WallAudit.measure(vertices,faces,valid,lo,hi,opts.wall,progress);
      summary.wall.topologyWarning=!closedOriented||summary.signedVolume<=0;
      summary.checks.minimumWall='sampled-normal-rays-not-global-minimum';
      if(summary.wall.selfIntersection){summary.selfIntersection=summary.wall.selfIntersection;delete summary.wall.selfIntersection;summary.checks.selfIntersection='nonadjacent-triangle-screen';}
      marks.thinWall=summary.wall.thinSamples.map(t=>t.position);
    }
    let preview=null;
    if(opts.preview){
      const middle=hi.map((x,k)=>(x+lo[k])/2);let radius=0;
      for(let i=0;i<V;i++)radius=Math.max(radius,Math.hypot(vertices[i*3]-middle[0],vertices[i*3+1]-middle[1],vertices[i*3+2]-middle[2]));
      radius=radius||1;
      const positions=new Float32Array(V*3),indices=new Uint32Array(3*validCount);
      for(let i=0;i<V;i++)for(let k=0;k<3;k++)positions[i*3+k]=(vertices[i*3+k]-middle[k])/radius;
      let n=0;for(let i=0;i<F;i++)if(valid[i]){indices[n++]=faces[3*i];indices[n++]=faces[3*i+1];indices[n++]=faces[3*i+2]}
      const normalizedMarks={};for(const [kind,points] of Object.entries(marks))normalizedMarks[kind]=new Float32Array(points.flatMap(point=>point.map((x,k)=>(x-middle[k])/radius)));
      preview={positions,indices,marks:normalizedMarks};
    }
    progress('完成网格检查',1);
    return {summary,preview};
  }
  globalThis.STLAudit={inspect,readSTL,MAX_TRI,MAX_BYTES,SMALL_AREA};
})();
