const widthButtons104=[0,4,8].map(mm=>{
 const button=$('w104-'+mm);
 button.onclick=()=>{
  if(working4||state.side104===mm)return;
  state.side104=mm;
  commit();
  // Reset preflight and any stale exports, even if the modal is closed.
  see4();
 };
 return [button,mm];
});
function syncWidth104(){
 for(const [button,mm] of widthButtons104){
  const active=state.side104===mm;
  button.classList.toggle('on',active);
  button.setAttribute('aria-pressed',String(active));
 }
 $('w104-current').textContent=state.side104?'每侧最多 +'+state.side104+' mm':'原宽';
}
$('w104-edit').onclick=()=>{
 if(working4)return;
 $('whole').close();setTab(2);view(0);
};
