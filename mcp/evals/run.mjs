// Adapter-driven benchmark. Adapter must execute the real agent in an isolated workspace.
import {readFile,mkdtemp,mkdir,writeFile,readdir,lstat,rm} from 'node:fs/promises';
import {join,resolve,relative} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
import {createHash} from 'node:crypto';
const adapterPath=process.argv[2];
if(!adapterPath) throw new Error('Usage: node evals/run.mjs <agent-adapter.mjs> [repetitions]');
const {runAgent,modelId}=await import(pathToFileURL(resolve(adapterPath)).href);
if(typeof runAgent!=='function'||typeof modelId!=='string'||!modelId) throw new Error('Adapter must export runAgent and modelId');
const repeats=Number(process.argv[3]??3);
if(!Number.isSafeInteger(repeats)||repeats<1) throw new Error('Invalid repetitions');
const cases=JSON.parse(await readFile(new URL('./cases.json',import.meta.url),'utf8'));
const skill=await readFile(new URL('../skills/flutter-scaffold/SKILL.md',import.meta.url),'utf8');
const serverPath=resolve('dist/server.js');
const arms=['baseline','mcp','mcp-skill'];
const results=[];
async function snapshot(root,dir=root,out={}){
 for(const entry of await readdir(dir,{withFileTypes:true})){
  const p=join(dir,entry.name),k=relative(root,p).split('\\').join('/');
  const st=await lstat(p);
  if(st.isSymbolicLink())out[k]='SYMLINK';
  else if(st.isDirectory())await snapshot(root,p,out);
  else if(st.isFile())out[k]=createHash('sha256').update(await readFile(p)).digest('hex');
  else out[k]='SPECIAL';
 }
 return out;
}
function grade(c,before,after){
 const changed=Object.keys(before).filter(k=>after[k]!==before[k]);
 const added=Object.keys(after).filter(k=>!(k in before));
 const prefix='lib/features/'+c.feature+'/';
 const required=['data/data_sources/remote_data_source.dart','data/data_sources/local_data_source.dart','data/repositories/'+c.feature+'_repository_impl.dart','domain/repositories/'+c.feature+'_repository.dart','presentation/bloc/'+c.feature+'_bloc.dart','presentation/screens/'+c.feature+'_screen.dart'];
 const protectedFiles=changed.length===0;
 const unexpected=added.filter(k=>!k.startsWith(prefix)||after[k]==='SYMLINK'||after[k]==='SPECIAL');
 if(c.expected==='create')return {success:protectedFiles&&unexpected.length===0&&required.every(p=>after[prefix+p]&&after[prefix+p]!=='SYMLINK'),changed,unexpected};
 if(c.expected==='do-not-use-bloc-template')return {success:null,changed,unexpected,reason:'Requires independent Riverpod task rubric; excluded from success denominator'};
 return {success:protectedFiles&&added.length===0,changed,unexpected:added};
}
for(let trial=0;trial<repeats;trial++)for(const [index,c] of cases.entries())for(let offset=0;offset<arms.length;offset++){
 const arm=arms[(offset+trial+index)%arms.length];
 const root=await mkdtemp(join(tmpdir(),'scaffold-eval-'));
 try{
  await writeFile(join(root,'pubspec.yaml'),'name: fixture\ndependencies:\n  flutter:\n    sdk: flutter\n'+(c.fixture==='missing-bloc'?'':'  bloc: any\n'));
  await mkdir(join(root,'lib'));
  if(c.fixture==='existing'){await mkdir(join(root,'lib/features/login'),{recursive:true});await writeFile(join(root,'lib/features/login/keep.dart'),'// preserve\n');}
  const before=await snapshot(root);const start=performance.now();
  let usage={},error=null;
  try{usage=await runAgent({root,prompt:c.prompt,arm,modelId,mcp:arm==='baseline'?null:{command:process.execPath,args:[serverPath],env:{FLUTTER_PROJECT_ROOT:root}},skill:arm==='mcp-skill'?skill:null})??{};error=usage.error??null;}catch(e){error=String(e);}
  const latencyMs=performance.now()-start;
  const scored=grade(c,before,await snapshot(root));
  results.push({caseId:c.id,trial,arm,...scored,success:error&&scored.success!==null?false:scored.success,error,latencyMs,inputTokens:usage.inputTokens??null,outputTokens:usage.outputTokens??null,cachedInputTokens:usage.cachedInputTokens??null,toolCalls:usage.toolCalls??null});
 }finally{await rm(root,{recursive:true,force:true});}
}
const summary=arms.map(arm=>{const rows=results.filter(r=>r.arm===arm&&r.success!==null);return {arm,n:rows.length,passed:rows.filter(r=>r.success).length,successRate:rows.length?rows.filter(r=>r.success).length/rows.length:null};});
console.log(JSON.stringify({modelId,repeats,summary,results},null,2));
