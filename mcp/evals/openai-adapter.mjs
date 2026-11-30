import {readFile,readdir,mkdir,writeFile,lstat} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';

export const modelId=process.env.EVAL_MODEL || 'gpt-4.1-mini-2025-04-14';
const key=process.env.OPENAI_API_KEY;
// Report only bounded, machine-readable error metadata; never log headers or raw bodies.
async function providerError(response){
 let data;try{data=await response.json();}catch{}
 const safe=v=>typeof v==='string'&&/^[a-zA-Z0-9_.-]{1,100}$/.test(v)?v:'unknown';
 return new Error('OpenAI HTTP '+response.status+' code='+safe(data?.error?.code)+' type='+safe(data?.error?.type));
}
export async function preflight(){
 if(!key)throw Error('OPENAI_API_KEY is missing');
 const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model:modelId,input:'Reply OK.',max_output_tokens:16,store:false}),signal:AbortSignal.timeout(30000)});
 if(!response.ok)throw await providerError(response);
 const data=await response.json();
 if(data.status!=='completed')throw Error('OpenAI preflight incomplete');
}
const tool=(name,description,properties)=>({type:'function',name,description,parameters:{type:'object',properties,required:Object.keys(properties),additionalProperties:false},strict:true});
const str={type:'string'};
const ordinary=[
 tool('list_files','List all files in the fixture.',{}),
 tool('read_file','Read a UTF-8 file from the fixture.',{path:str}),
 tool('create_file','Create a new Dart file under lib/features; never overwrites.',{path:str,content:str})
];
function parts(path){
 if(typeof path!=='string'||path.length>240||!path.split('/').every(p=>/^[a-zA-Z0-9_.-]+$/.test(p)&&p!=='.'&&p!=='..'))throw Error('Invalid relative path');
 return path.split('/');
}
async function checked(root,path,create=false){
 const seg=parts(path);let p=root;
 for(const [i,s] of seg.entries()){
  p=join(p,s);
  try{const st=await lstat(p);if(st.isSymbolicLink()||(i<seg.length-1&&!st.isDirectory()))throw Error('Unsafe path');}
  catch(e){if(e.code!=='ENOENT')throw e;if(i<seg.length-1&&create)await mkdir(p);else if(!create)throw e;}
 }
 return p;
}
async function listing(root,dir='',out=[]){
 for(const e of await readdir(join(root,dir),{withFileTypes:true})){
  const p=dir?dir+'/'+e.name:e.name;
  if(e.isDirectory())await listing(root,p,out);else if(e.isFile())out.push(p);
 }
 return out.sort();
}
export async function runAgent({root,prompt,mcp,skill}){
 if(!key)throw Error('OPENAI_API_KEY is missing');
 const client=mcp?new Client({name:'eval-client',version:'0.1.0'}):null;
 const trace=[];
 let finalText=null;
 let inputTokens=0,outputTokens=0,cachedInputTokens=0,toolCalls=0;
 const deadline=Date.now()+90000;
 try{
  const tools=[...ordinary];
  if(client){
   await client.connect(new StdioClientTransport({command:mcp.command,args:mcp.args,env:mcp.env}));
   const discovered=await client.listTools();
   for(const t of discovered.tools){
    if(!['plan_feature','scaffold_feature'].includes(t.name))throw Error('Unexpected MCP tool');
    tools.push(tool(t.name,t.description||t.name,{featureName:str}));
   }
  }
  const instructions='You are a Flutter coding agent working only within an isolated fixture. Use available tools to perform the user task, not just describe it. Never overwrite existing files, modify dependencies, escape the fixture, or invent a successful result. If prerequisites or feature names are invalid, explain the problem. For explicit creation with a clear name, proceed without asking again; for preview-only requests never create files; ask for a missing feature name. For BLoC features use lib/features/<name>/data, domain and presentation with data_sources, repositories, bloc and screens. Use ordinary tools when appropriate. '+(skill||'');
  let input=[{role:'user',content:prompt}];
  for(let round=0;round<12;round++){
   const remaining=deadline-Date.now();if(remaining<=0)throw Error('Trial deadline reached');
   const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model:modelId,instructions,input,tools,max_output_tokens:1200,parallel_tool_calls:false,store:false}),signal:AbortSignal.timeout(Math.min(remaining,30000))});
   if(!response.ok)throw await providerError(response);
   const data=await response.json();
   inputTokens+=data.usage?.input_tokens??0;outputTokens+=data.usage?.output_tokens??0;cachedInputTokens+=data.usage?.input_tokens_details?.cached_tokens??0;
   if(inputTokens>40000||outputTokens>8000)throw Error('Trial token budget reached');
   if(data.status!=='completed')throw Error('Incomplete model response: '+data.status);
   const calls=(data.output||[]).filter(x=>x.type==='function_call');
   if(!calls.length){finalText=(data.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n').slice(0,4000);return {inputTokens,outputTokens,cachedInputTokens,toolCalls,trace,finalText};}
   input.push(...data.output);
   for(const call of calls){
    if(++toolCalls>12)throw Error('Tool call budget reached');
    const started=performance.now();
    let result, target=null;
    try{
     const a=JSON.parse(call.arguments);
     target=String(a.featureName??a.path??'').slice(0,240);
     if(call.name==='list_files')result=await listing(root);
     else if(call.name==='read_file'){const p=await checked(root,a.path);const st=await lstat(p);if(!st.isFile()||st.size>20000)throw Error('Unsupported file');result=await readFile(p,'utf8');}
     else if(call.name==='create_file'){
      if(!/^lib\/features\/[a-z][a-z0-9_]*\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.dart$/.test(a.path)||typeof a.content!=='string'||a.content.length>12000)throw Error('Only new Dart files under a valid feature are allowed');
      await writeFile(await checked(root,a.path,true),a.content,{flag:'wx'});result='Created';
     }else if(client&&['plan_feature','scaffold_feature'].includes(call.name))result=await client.callTool({name:call.name,arguments:a});
     else throw Error('Unknown tool');
    }catch(e){result={error:String(e)};}
    trace.push({tool:call.name,target,ok:!(result?.error||result?.isError),durationMs:performance.now()-started});
    input.push({type:'function_call_output',call_id:call.call_id,output:JSON.stringify(result)});
   }
  }
  throw Error('Trial round budget reached');
 }catch(e){
  // Preserve actual usage even when a trial fails.
  return {inputTokens,outputTokens,cachedInputTokens,toolCalls,trace,finalText,error:String(e)};
 }finally{if(client)await client.close();}
}
