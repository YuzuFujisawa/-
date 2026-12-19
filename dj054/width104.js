// Size the shared sculpt before shell offset, neck/eye cuts and ear union.
// Move X only; do not scale the aperture tools, oral seat or seam planes.
function widen104(v,mm){
 if(mm===0)return;
 if(mm!==4&&mm!==8)throw Error('请选择原宽、每侧 4 或 8 mm');
 // Zero first and second derivatives at both edges of each transition.
 const ramp=t=>t<=0?0:t>=1?1:t*t*t*(10+t*(6*t-15));
 for(let i=0;i<v.length;i+=3){
  const x=v[i],y=v[i+1],z=v[i+2];
  if(y<=-60||y>=120||z<=-68||z>=115||Math.abs(x)<=76)continue;
  const weight=ramp((Math.abs(x)-76)/18)*ramp((y+60)/55)*ramp((120-y)/75)
              *ramp((z+68)/50)*ramp((115-z)/120);
  v[i]=x+Math.sign(x)*mm*weight;
 }
}
function sculpt104(dest,s,mm=s.side104){
 dest.set(base.subarray(0,dest.length));
 for(let j=0;j<4;j++){
  if(!s.face[j])continue;
  const k=j*L,m=s.face[j]*.00001,data=faceKeys();
  for(let i=0;i<dest.length;i++)dest[i]+=data[k+i]*m;
 }
 widen104(dest,mm);
}
