import {Pool} from 'pg';
import {readFileSync} from 'node:fs';
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {z} from 'zod';
import {Inspector} from './inspector.js';
const connectionString=process.env.POSTGRES_METADATA_URL;
if(!connectionString)throw Error('Set POSTGRES_METADATA_URL for a dedicated restricted database role');
const url=new URL(connectionString);
if(!['postgres:','postgresql:'].includes(url.protocol))throw Error('Invalid database URL');
// Do not allow connection-string options to override explicit TLS or client settings.
if(url.search||url.hash)throw Error('Database URL must not include query parameters or fragments');
const local=process.env.POSTGRES_METADATA_LOCAL==='1';
if(local&&!['localhost','127.0.0.1','[::1]'].includes(url.hostname))throw Error('Local mode requires loopback');
const ca=process.env.POSTGRES_METADATA_CA_FILE;
const pool=new Pool({connectionString,ssl:local?false:{rejectUnauthorized:true,...(ca?{ca:readFileSync(ca,'utf8')}:{})},max:2,connectionTimeoutMillis:5000,query_timeout:5000});
const schemas=new Set((process.env.POSTGRES_METADATA_SCHEMAS||'public').split(',').map(s=>s.trim()).filter(Boolean));
if(!schemas.size||[...schemas].some(s=>!/^[a-z][a-z0-9_]{0,62}$/.test(s)||s.startsWith('pg_')||['information_schema','auth','storage','vault'].includes(s)))throw Error('Invalid schema allowlist');
const inspector=new Inspector(pool,schemas);
const server=new McpServer({name:'postgres-metadata-inspector',version:'0.1.0'});
async function respond(fn:()=>Promise<unknown>){
 try{return {content:[{type:'text' as const,text:JSON.stringify(await fn())}]};}
 catch{return {isError:true,content:[{type:'text' as const,text:'Metadata inspection failed or request was not permitted.'}]};}
}
server.registerTool('list_tables',{description:'List visible tables and RLS flags in an allowed schema. No table rows.',inputSchema:{schema:z.string().max(63)},annotations:{readOnlyHint:true}},({schema})=>respond(()=>inspector.listTables(schema)));
server.registerTool('describe_table',{description:'List visible column metadata for an allowed table. No defaults or row values.',inputSchema:{schema:z.string().max(63),table:z.string().max(63)},annotations:{readOnlyHint:true}},({schema,table})=>respond(()=>inspector.describeTable(schema,table)));
await server.connect(new StdioServerTransport());
