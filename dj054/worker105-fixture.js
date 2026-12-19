// Only the geometry and assembly fixture are synthetic. Keep the real STL audit worker.
for(const id of ['studio-three','studio-compress','studio-model-data'])$(id).textContent='';
$('print105-model').textContent=[
 'const pos=[],sculpt104=()=>{},solidKernel04=async()=>({});',
 'const tetra={v:new Float32Array(['+tetra.v+']),f:new Uint32Array(['+tetra.f+'])};',
 binary.toString(),
 'let blocked,warning;',
 'function '+context.headBuild.toString().replace('headBuild(){','headBuild(K,{fail,nose,insert,...flags}){blocked=flags.blocked;warning=flags.warning;'),
 'PrintPreflight.run=async function '+api.run.toString().slice(6)+';'
].join('\n');
context.clean=()=>({blocked,warning,fail,nose,insert});
