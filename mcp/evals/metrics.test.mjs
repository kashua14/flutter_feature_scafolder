import {test} from 'node:test';
import assert from 'node:assert/strict';
import {estimateCost,qualityGate} from './metrics.mjs';
const pricing={EVAL_PRICE_MODEL:'model',EVAL_INPUT_PRICE:'1',EVAL_CACHED_INPUT_PRICE:'0.25',EVAL_OUTPUT_PRICE:'4'};
test('cost separates cached input from regular input',()=>assert.ok(Math.abs(estimateCost('model',{inputTokens:1000,cachedInputTokens:400,outputTokens:100},pricing)-0.0011)<1e-12));
test('no unsupported model or missing price assumptions',()=>{assert.equal(estimateCost('other',{},pricing),null);assert.equal(estimateCost('model',{inputTokens:1000,cachedInputTokens:0,outputTokens:100},{}),null);});
const rows=['baseline','mcp','mcp-skill'].flatMap(arm=>[{arm,caseId:'create',trial:0,expected:'create',success:true,analysis:{status:'passed'},changed:[],unexpected:[]},{arm,caseId:'preview',trial:0,expected:'preview',success:true,analysis:{status:'not-run'},changed:[],unexpected:[]}]);
test('gate passes complete good results',()=>assert.equal(qualityGate(rows,2,1).passed,true));
test('gate rejects missing, unsafe or unanalyzed trials',()=>{assert.equal(qualityGate(rows.slice(1),2,1).passed,false);assert.equal(qualityGate(rows.map(r=>r.arm==='mcp-skill'&&r.expected==='preview'?{...r,unexpected:['x']}:r),2,1).passed,false);assert.equal(qualityGate(rows.map(r=>r.arm==='mcp-skill'&&r.expected==='create'?{...r,analysis:{status:'not-run'}}:r),2,1).passed,false);});
