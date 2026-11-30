import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const load=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'));
test('extended suite includes all smoke cases and 50 unique scenario IDs',()=>{
 const smoke=load('./cases.json'),extended=load('./cases-v4.json');
 assert.equal(extended.length,50);
 assert.equal(new Set(extended.map(c=>c.id)).size,50);
 assert.deepEqual(extended.slice(0,smoke.length),smoke);
 for(const c of extended){
  assert.ok(c.prompt.trim());
  assert.ok(['create','preserve','reject','preview','clarify'].includes(c.expected));
  if(c.fixture==='existing'||['create','preview'].includes(c.expected))assert.match(c.feature,/^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/);
  if(c.expected==='clarify')assert.equal(c.feature,'');
 }
});
