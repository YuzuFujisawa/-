   const a=w.review.totals,e=w.review.examples;
   if(w.belowTarget){
    lines.push('近正对短读数 '+a.opposing+' · 斜向 '+a.oblique+' · 反测无有效读数 '+a.unresolved);
    const at=e.paired||e.opposing||e.oblique;
    if(a.opposing){
     lines.push('优先复核：'+at.region+'，双向近正对且均偏薄 '+a.paired+' 点。');
    }else{
     lines.push('短读数均为斜向，切缘和孔边仍需核对截面。');
    }
    lines.push(at.region+' · '+fmt(at.distance,3)+' mm，起点 XYZ '+at.position.map(x=>fmt(x,2)).join(' / '));
   }
