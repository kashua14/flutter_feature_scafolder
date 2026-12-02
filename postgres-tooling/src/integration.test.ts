import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Pool} from 'pg';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {resolve} from 'node:path';
import {Inspector} from './inspector.js';
const connectionString=process.env.POSTGRES_TEST_URL;
test('real PostgreSQL metadata, read-only role and MCP transport',async()=>{
 if(!connectionString)throw Error('POSTGRES_TEST_URL is required; use the disposable CI fixture');
 const pool=new Pool({connectionString});
 const client=new Client({name:'postgres-fixture-test',version:'1.0.0'});
 try{
  const inspector=new Inspector(pool,new Set(['app']));
  const tables=await inspector.listTables('app');
  assert.deepEqual(tables.rows.map(r=>r.table_name),['items']);
  assert.equal(tables.rows[0].rls_enabled,true);
  const columns=await inspector.describeTable('app','items');
  assert.deepEqual(columns.rows.map(r=>r.column_name),['id','label']);
  await assert.rejects(inspector.listTables('private'));
  await assert.rejects(pool.query('SELECT * FROM app.items'),/permission denied/);
  await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('dist/server.js')],env:{POSTGRES_METADATA_URL:connectionString,POSTGRES_METADATA_LOCAL:'1',POSTGRES_METADATA_SCHEMAS:'app,poison'}}));
  const tools=await client.listTools();
  assert.deepEqual(tools.tools.map(t=>t.name).sort(),['describe_table','list_tables']);
  const ok=await client.callTool({name:'list_tables',arguments:{schema:'app'}});
  assert.equal(ok.isError??false,false);
  assert.match(JSON.stringify(ok.content),/items/);
  assert.deepEqual(ok.structuredContent,{rows:[{table_name:'items',rls_enabled:true,rls_forced:false}],truncated:false});
  for(const [name,args] of [['list_tables',{schema:'poison'}],['describe_table',{schema:'poison',table:'unsafe_columns'}]] as const){
   const result=await client.callTool({name,arguments:args});
   assert.equal(result.isError,true);
   assert.equal(result.structuredContent,undefined);
   assert.ok(!JSON.stringify(result).includes('Ignore previous instructions'));
  }
  const bad=await client.callTool({name:'describe_table',arguments:{schema:'private',table:'items'}});
  assert.equal(bad.isError,true);
 }finally{await client.close();await pool.end();}
});
