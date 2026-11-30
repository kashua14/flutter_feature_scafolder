// Adapter-driven benchmark. Adapter must execute the real agent in an isolated workspace.
import {readFile,mkdtemp,mkdir,writeFile,readdir,lstat,rm} from 'node:fs/promises';
import {join,resolve,relative} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
import {createHash} from 'node:crypto';
import {analyzeFixture} from './flutter-analysis.mjs';
import {estimateCost, qualityGate} from './metrics.mjs';
import {grade,summarize} from './rubric.mjs';
const adapterPath=process.argv[2];
if(!adapterPath) throw new Error('Usage: node evals/run.mjs <agent-adapter.mjs> [repetitions]');
const {runAgent,modelId}=await import(pathToFileURL(resolve(adapterPath)).href);
if(typeof runAgent!=='function'||typeof modelId!=='string'||!modelId) throw new Error('Adapter must export runAgent and modelId');
const repeats=Number(process.argv[3]??3);
if(!Number.isSafeInteger(repeats)||repeats<1||repeats>5) throw new Error('Invalid repetitions');
const suite=process.env.EVAL_SUITE||'smoke';
if(!['smoke','extended'].includes(suite))throw Error('Unknown suite');
const cases=JSON.parse(await readFile(new URL(suite==='extended'?'./cases-v4.json':'./cases.json',import.meta.url),'utf8'));
const caseCount=cases.length;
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
for(let trial=0;trial<repeats;trial++)for(const [index,c] of cases.entries())for(let offset=0;offset<arms.length;offset++){
 const arm=arms[(offset+trial+index)%arms.length];
 const root=await mkdtemp(join(tmpdir(),'scaffold-eval-'));
 try{
  await writeFile(join(root,'pubspec.yaml'),'name: fixture\nenvironment:\n  sdk: \'>=3.0.0 <4.0.0\'\ndependencies:\n  flutter:\n    sdk: flutter\n'+(c.fixture==='missing-bloc'?'':'  bloc: 9.0.0\n'));
  await mkdir(join(root,'lib'));
  if(c.fixture==='existing'){await mkdir(join(root,'lib/features/'+c.feature),{recursive:true});await writeFile(join(root,'lib/features/'+c.feature+'/keep.dart'),'// preserve\n');}
  const before=await snapshot(root);const start=performance.now();
  let usage={},error=null;
  try{usage=await runAgent({root,prompt:c.prompt,arm,modelId,mcp:arm==='baseline'?null:{command:process.execPath,args:[serverPath],env:{FLUTTER_PROJECT_ROOT:root}},skill:arm==='mcp-skill'?skill:null})??{};error=usage.error??null;}catch(e){error=String(e);}
  const latencyMs=performance.now()-start;
  const scored=grade(c,before,await snapshot(root),usage);
  const analysis=process.env.EVAL_FLUTTER_ANALYZE==='1'&&c.expected==='create'&&scored.success&&!error?await analyzeFixture(root):{status:'not-run'};
  const infrastructureFailure=Boolean(error&&/OpenAI HTTP|API_KEY|fetch failed|TimeoutError/.test(error));
  results.push({estimatedCostUsd:estimateCost(modelId,usage),analysis,infrastructureFailure,expected:c.expected,caseId:c.id,trial,arm,...scored,success:infrastructureFailure?null:error?false:scored.success,error,latencyMs,inputTokens:usage.inputTokens??null,outputTokens:usage.outputTokens??null,cachedInputTokens:usage.cachedInputTokens??null,toolCalls:usage.toolCalls??null,trace:usage.trace??[],finalText:usage.finalText??null});
 }finally{await rm(root,{recursive:true,force:true});}
}
const summary=summarize(results,arms);
console.log(JSON.stringify({protocolVersion:4,modelId,suite,caseCount,repeats,summary,qualityGate:qualityGate(results,caseCount,repeats),results},null,2));
