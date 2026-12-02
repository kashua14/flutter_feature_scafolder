import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {Pool} from 'pg';
import {Inspector,bounded,validateSchema,validateTable,TABLES_SQL,COLUMNS_SQL} from './inspector.js';
test('schema allowlist and identifier constraints',()=>{
 const allowed=new Set(['public']);
 validateSchema('public',allowed);
 assert.throws(()=>validateSchema('auth',allowed));
 assert.throws(()=>validateSchema("public'; DROP TABLE a;--",allowed));
 assert.throws(()=>validateTable('foo.bar'));
 assert.throws(()=>validateTable('a'.repeat(64)));
});
test('bounded output is explicit',()=>{const r=bounded(Array.from({length:101},(_,i)=>i));assert.equal(r.rows.length,100);assert.equal(r.truncated,true);assert.equal(bounded([1]).truncated,false);});
function fixture(fail=false){
 const calls:{sql:string,params?:string[]}[]=[];let released=false;
 const client={query:async(sql:string,params?:string[])=>{calls.push({sql,params});if(fail&&params)throw Error('simulated');return {rows:[{table_name:'items'}]};},release:()=>{released=true;}};
 return {calls,released:()=>released,pool:{connect:async()=>client} as unknown as Pool};
}
test('queries run read-only with bound arguments and release connection',async()=>{
 const f=fixture(),i=new Inspector(f.pool,new Set(['public']));
 await i.listTables('public');
 assert.equal(f.calls[0].sql,'BEGIN READ ONLY');
 assert.deepEqual(f.calls.find(c=>c.sql===TABLES_SQL)?.params,['public']);
 assert.equal(f.calls.at(-1)?.sql,'COMMIT');
 assert.equal(f.released(),true);
});
test('describe table uses fixed SQL and schema/table parameters',async()=>{
 const f=fixture(),i=new Inspector(f.pool,new Set(['public']));
 await i.describeTable('public','items');
 assert.deepEqual(f.calls.find(c=>c.sql===COLUMNS_SQL)?.params,['public','items']);
});
test('invalid requests do not connect; failures roll back',async()=>{
 const f=fixture(true),i=new Inspector(f.pool,new Set(['public']));
 await assert.rejects(i.listTables('auth'));assert.equal(f.calls.length,0);
 await assert.rejects(i.describeTable('public','items'));
 assert.equal(f.calls.at(-1)?.sql,'ROLLBACK');assert.equal(f.released(),true);
});
