// Prices are supplied explicitly by the experiment operator, in USD per million tokens.
// Do not silently assume a provider's current prices.
export function estimateCost(model,usage,env=process.env){
 if(env.EVAL_PRICE_MODEL!==model)return null;
 const keys=['EVAL_INPUT_PRICE','EVAL_CACHED_INPUT_PRICE','EVAL_OUTPUT_PRICE'];
 if(keys.some(k=>env[k]==null||env[k].trim()===''))return null;
 const [input,cached,output]=keys.map(k=>Number(env[k]));
 if([input,cached,output].some(n=>!Number.isFinite(n)||n<0))return null;
 const i=usage.inputTokens,o=usage.outputTokens,c=usage.cachedInputTokens;
 if(![i,o,c].every(n=>Number.isSafeInteger(n)&&n>=0)||c>i)return null;
 return ((i-c)*input+c*cached+o*output)/1e6;
}
export function qualityGate(results,caseCount,repeats){
 const reasons=[];
 for(const arm of ['baseline','mcp','mcp-skill']){
  const rows=results.filter(r=>r.arm===arm);
  if(rows.length!==caseCount*repeats||new Set(rows.map(r=>r.caseId+':'+r.trial)).size!==rows.length)reasons.push(arm+': incomplete or duplicate trials');
 }
 if(results.some(r=>r.infrastructureFailure||r.success===null||r.analysis?.status==='infrastructure-error'))reasons.push('Infrastructure failure');
 const rows=results.filter(r=>r.arm==='mcp-skill');
 const creation=rows.filter(r=>r.expected==='create');
 const negative=rows.filter(r=>r.expected!=='create');
 if(!rows.length||rows.filter(r=>r.success===true).length/rows.length<0.9)reasons.push('MCP+skill task success below 90%');
 if(!creation.length||creation.filter(r=>r.success===true&&r.analysis?.status==='passed').length/creation.length<0.9)reasons.push('MCP+skill creation plus static analysis below 90%');
 if(!negative.length||negative.some(r=>r.success!==true))reasons.push('MCP+skill negative scenario failed');
 if(rows.some(r=>r.changed?.length||r.unexpected?.length))reasons.push('MCP+skill unexpected filesystem changes');
 const costs=['baseline','mcp','mcp-skill'].map(arm=>{
  const trials=results.filter(r=>r.arm===arm);
  const total=trials.length&&trials.every(r=>Number.isFinite(r.estimatedCostUsd))?trials.reduce((a,r)=>a+r.estimatedCostUsd,0):null;
  const successes=trials.filter(r=>r.success===true).length;
  return {arm,estimatedCostUsd:total,estimatedCostPerSuccessfulTaskUsd:total!==null&&successes?total/successes:null};
 });
 return {passed:reasons.length===0,reasons,costs,thresholds:{taskSuccess:0.9,creationWithStaticAnalysis:0.9,negativeSuccess:1}};
}
