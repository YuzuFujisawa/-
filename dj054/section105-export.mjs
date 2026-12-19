// Standalone report rendered with the editor's own section projection.
import fs from 'node:fs';
const [src,dest]=process.argv.slice(2);
const rows=JSON.parse(fs.readFileSync(src,'utf8'));
const code=fs.readFileSync(new URL('./section105-ui.js',import.meta.url),'utf8');
const diagram=new Function(code+';return diagram105')();
const names=['默认脸 · 原宽','全 −100 · 原宽','关闭鼻部和下巴补厚 · 对照件','全 −100 · 每侧 +8 mm'];
const groups=names.map((title,i)=>{
 const parts=rows.slice(i*2,i*2+2);
 const views=parts.map((r,j)=>r.review.sections.map(t=>{
  const caption=(j?'后壳':'前壳')+' · '+t.region;
  const kind=t.paired?'双向近正对':t.alignment>=.95?'近正对':'斜向';
  return '<figure><figcaption>'+caption+'</figcaption>'+diagram(t)+
   '<b>'+kind+' '+t.distance.toFixed(3)+' mm</b><p>起点 XYZ · '+t.position.map(x=>x.toFixed(2)).join(' / ')+'</p></figure>';
 }).join('')).join('');
 const sum=k=>parts.reduce((n,p)=>n+p.review.totals[k],0);
 return '<details '+(i===0?'open':'')+'><summary>'+title+'</summary><p>近正对 '+sum('opposing')+' 点，其中双向均偏薄 '+sum('paired')+' 点；斜向 '+sum('oblique')+' 点。</p><div>'+views+'</div></details>';
});
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>V10.5 · 真实 STL 局部截面</title>
<style>
*{box-sizing:border-box}body{background:#111d25;color:#edf7fa;font:15px/1.6 system-ui,sans-serif;margin:0 auto;padding:16px;max-width:980px}
h1{font-size:22px}p{color:#bfced8;margin:6px 0 14px}details{border-top:1px solid #52717e}
summary{color:#acf2e3;padding:13px 0;cursor:pointer;font-size:17px;font-weight:650}
figure{margin:0}figcaption{font-weight:600}figure p{font-size:12px}b{color:#ffb779}
div{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr))}
svg{display:block;width:100%;aspect-ratio:3/2;margin:6px 0;background:#09141c;overflow:hidden}
</style><main><h1>V10.5 · 真实 STL 局部截面</h1>
<p>每幅 12 × 8 mm。青线为网格截面，白点为测量起点，橙线为实测路径。每区选一处，优先显示双向近正对的短读数。切缘斜向短读数不等于整片壳体的壁厚。</p>
${groups.join('')}</main></html>`;
fs.writeFileSync(dest,html);
