// One station for the mesh, section annotation and thickness readout.
function toothStation106(m,x,u=x/(m.d53.end*m.a)){
 const d=m.d53,A=m.a+2.1,H=m.h+2.1;
 const rim=m.line(x)-m.span(x),end=smooth53((Math.abs(u)-.89)/.11);
 function station(inset){
  const w=(x/(A-inset))**2;
  return m.line(x)-Math.sqrt(1-w)*(H-inset-.6*m.r*m.h*w*inset/2.1);
 }
 const roof=station(0),s0=station(.29),s1=station(1.26);
 const {exposed}=crown53(m,d,x),t1=rim+exposed;
 const rad=Math.min(.94,.43*exposed+.26,.5*(t1-s1)),tb=t1-rad;
 const tr=Math.min(rim+Math.min(.32,.1*exposed),tb-.35);
 const lip=4.24+.19*end,edge=3.98+.19*end;
 const gauge=gaugeFit(m,d,x,tr,tb,t1,end,exposed,edge);
 return {roof,t0:roof-.22,s0,s1,rad,tb,tr,lip,edge,gauge};
}
