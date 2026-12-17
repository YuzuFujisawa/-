// DJ05.4. Share the actual insert surface, including the rolled tongue.
function cup54(m,x,t){
 const r=Math.hypot(x/(m.a+2.1),(t-m.line(x))/(m.h+2.1));
 return Math.max(5.5,5.5+(m.depth-5.5)*dome53(r)-smooth53((1-r)/.26)*relief(m,x,t,3))
}
function archMesh(s,m,F,quick=false){
 const {a,h,bend,r}=m,A=a+2.1,H=h+2.1,d=m.d53;
 const V=[],I=[];let prev,first;
 const segments=quick?112:224;
 for(let j=0;j<=segments;j++){
  const u=2*j/segments-1,x=d.end*a*u;
  const rim=m.line(x)-m.span(x),end=smooth53((Math.abs(u)-.89)/.11);
  // Follow the same inward ring family as the chamfered stepped socket.
  function station(inset){let w=(x/(A-inset))**2;return m.line(x)-Math.sqrt(1-w)*(H-inset-.6*r*h*w*inset/2.1)}
  const roof=station(0),t0=roof-.22,s0=station(.29),s1=station(1.26);
  const {exposed}=crown53(m,d,x),t1=rim+exposed;
  const rad=Math.min(.94,.43*exposed+.26,.5*(t1-s1)),tb=t1-rad;
  const pts=[];
  function push(t,z){pts.push(V.length/3);V.push(x,F(x,t)+z,-t)}
  // Start completely inside the upper wall. The leading surface runs around
  // the socket and transitions to a crown with a vertical tangent at the roll.
  const lip=4.24+.19*end,edge=3.98+.19*end;
  push(t0,6.34);push(roof,5.90);push(s0,5.66);
  const n=quick?4:8;
  for(let k=1;k<=n;k++)push(s0+(s1-s0)*k/n,5.50+(lip-5.50)*smooth53(k/n));
  for(let k=1;k<n;k++)push(s1+(tb-s1)*k/n,lip+(edge-lip)*smooth53(k/n));
  // Return a fillet to the roof, retaining a clear undercut at the free tip.
  const cup=t=>cup54(m,x,t);
  const tr=Math.min(rim+Math.min(.32,.1*exposed),tb-.35),run=tb-tr;
  const te=tr+Math.min(.90,.5*run),ts=tr+Math.min(1.65,.8*run);
  const heel=Math.max(5.24,Math.min(7.18-.50*end+.095*Math.min(exposed,4),cup(tr)-.94,cup(tb)-1.18,cup(t1)-1.07));
  const z0=heel+.06,z3=cup(te)+.095,z2=z3-Math.min(.58*(z3-z0),Math.max(.17,z3-cup(tr)+.08));
  const mid=(edge+heel)/2,b=(heel-edge)/2;
  for(let k=0;k<=2*n;k++){let angle=Math.PI*k/(2*n);push(tb+rad*Math.sin(angle),mid-b*Math.cos(angle))}
  for(let k=1;k<=4;k++)push(tb+(ts-tb)*k/4,heel+(z0-heel)*smooth53(k/4));
  for(let k=1;k<=2*n;k++){
   let f=k/(2*n),g=1-f;
   push(tr+(ts-tr)*g*g*g+(te-tr)*f*f*f,z0*g*g*(1+2*f)+3*g*f*f*z2+f*f*f*z3)
  }
  push(te,cup(te)+1.22);
  for(let k=n-1;k>=0;k--){let t=t0+(te-t0)*k/n;push(t,cup(t)+1.22)}
  if(prev){for(let l=0;l<pts.length;l++){let k=(l+1)%pts.length;I.push(prev[l],prev[k],pts[k],prev[l],pts[k],pts[l])}}else first=pts;
  prev=pts;
 }
 // Triangulate the two concave end sections in their own YZ planes.
 function cap(points){
  const p=points.slice(),y=i=>V[3*i+1],z=i=>V[3*i+2];
  function turn(a,b,c){return (y(b)-y(a))*(z(c)-z(a))-(y(c)-y(a))*(z(b)-z(a))}
  const dir=Math.sign(p.reduce((sum,a,i)=>sum+turn(p[0],a,p[(i+1)%p.length]),0));
  while(p.length>3){
   let best=-1,area=0;
   for(let i=0;i<p.length;i++){
    let a=p[(i+p.length-1)%p.length],b=p[i],c=p[(i+1)%p.length],w=dir*turn(a,b,c);
    if(w<=area||p.some(k=>k!==a&&k!==b&&k!==c&&dir*turn(a,b,k)>=-1e-10&&dir*turn(b,c,k)>=-1e-10&&dir*turn(c,a,k)>=-1e-10))continue;
    best=i;area=w
   }
   if(best<0)throw Error('牙排端部过窄，请微调嘴型');
   I.push(p[(best+p.length-1)%p.length],p[best],p[(best+1)%p.length]);p.splice(best,1)
  }
  I.push(...p)
 }
 cap(first.slice().reverse());cap(prev);
