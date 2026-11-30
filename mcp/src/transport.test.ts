import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';

test('MCP stdio discovery, preview, generation and rejection',async()=>{
 const root=await mkdtemp(join(tmpdir(),'mcp-integration-'));
 const client=new Client({name:'integration-test',version:'1.0.0'});
 try {
  await writeFile(join(root,'pubspec.yaml'),'name: fixture\ndependencies:\n  bloc: any\n');
  await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('dist/server.js')],env:{FLUTTER_PROJECT_ROOT:root}}));
  const tools=await client.listTools();
  assert.deepEqual(tools.tools.map(t=>t.name).sort(),['plan_feature','scaffold_feature']);
  const preview=await client.callTool({name:'plan_feature',arguments:{featureName:'login'}});
  assert.notEqual(preview.isError,true);
  assert.deepEqual(await readdir(root),['pubspec.yaml']);
  const generated=await client.callTool({name:'scaffold_feature',arguments:{featureName:'login'}});
  assert.notEqual(generated.isError,true);
  const path=join(root,'lib/features/login/domain/repositories/login_repository.dart');
  const original=await readFile(path,'utf8');
  assert.match(original,/LoginRepository/);
  const conflict=await client.callTool({name:'scaffold_feature',arguments:{featureName:'login'}});
  assert.equal(conflict.isError,true);
  assert.equal(await readFile(path,'utf8'),original);
  const invalid=await client.callTool({name:'scaffold_feature',arguments:{featureName:'../escape'}});
  assert.equal(invalid.isError,true);
 }finally{await client.close();await rm(root,{recursive:true,force:true});}
});
