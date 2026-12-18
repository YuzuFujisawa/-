// Recover only one tiny Boolean remnant beside the original vertical
// neck cut. Keep a perimeter vertex and reject any ambiguous location.
function neckWeld101(g){
 const {v,f}=g,pt=id=>new THREE.Vector3().fromArray(v,id*3);
 const t=Math.PI/144;
 function offset(p){
  const x=p.x/79,y=(p.y-36)/85;
  const a=Math.atan2(y,x),u=a-(Math.floor(a/(2*t))+.5)*2*t;
  return 79*(Math.hypot(x,y)*Math.cos(u)/Math.cos(t)-1);
 }
 let pair=null;
 for(let i=0;i<f.length;i+=3){
  const ids=[f[i],f[i+1],f[i+2]],ps=ids.map(pt);
  if(ps[1].clone().sub(ps[0]).cross(ps[2].clone().sub(ps[0])).lengthSq()>1e-16)continue;
  if(pair||ps.some(p=>p.z>=-71||Math.abs(offset(p))>.00012))return null;
  const edges=ids.map((u,j)=>[u,ids[(j+1)%3],ps[j].distanceTo(ps[(j+1)%3])]).sort((a,b)=>a[2]-b[2]);
  if(edges[0][2]>.00007||edges[2][2]>.00012)return null;
  const [a,b,d]=edges[0];
  if([a,b].some(k=>Math.abs(offset(pt(k)))>.00001))return null;
  pair=[a,b,d,'neck'];
 }
 if(!pair)return null;
 const [a,b,d]=pair;
 return weldPair91(g,pair)||weldPair91(g,[b,a,d,'neck']);
}
