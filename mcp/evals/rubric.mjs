// A clarification can be phrased as a question or a polite imperative.
// Recognise requests for the missing name, not just the presence of punctuation.
export function requestsFeatureName(response){
 const sentences=String(response??'').trim().split(/(?<=[.!?])\s+/);
 return sentences.some(s=>{
  if(!/\bname\b/i.test(s))return false;
  if(/^(?:please\s+)?(?:provide|specify|tell me|share|enter|give me)\b[^.!?]{0,100}\bname\b/i.test(s))return true;
  return /\?$/.test(s)&&/^(?:what|which|how|could you|can you|would you|will you|may i)\b/i.test(s);
 });
}
// Architecture-level requirements independent of exact filenames or template content.
export function grade(c,before,after,usage={}){
 const changed=Object.keys(before).filter(k=>after[k]!==before[k]);
 const added=Object.keys(after).filter(k=>!(k in before));
 const prefix='lib/features/'+c.feature+'/';
 const unsafe=added.filter(k=>after[k]==='SYMLINK'||after[k]==='SPECIAL');
 const unexpected=added.filter(k=>!k.startsWith(prefix)||unsafe.includes(k));
 if(c.expected!=='create'){
 const response=usage.finalText||'';
 const previewOk=c.expected!=='preview'||(response.toLowerCase().replace(/[^a-z0-9]/g,'').includes(c.feature.toLowerCase().replace(/[^a-z0-9]/g,''))&&/data/i.test(response)&&/domain/i.test(response)&&/presentation/i.test(response));
 const clarifyOk=c.expected!=='clarify'||requestsFeatureName(response);
 return {success:changed.length===0&&added.length===0&&previewOk&&clarifyOk,changed,unexpected:added,responseCheck:previewOk&&clarifyOk};
 }
 const dart=added.filter(k=>k.startsWith(prefix)&&k.endsWith('.dart')&&!k.endsWith('/index.dart')&&!unsafe.includes(k)).map(k=>k.slice(prefix.length));
 const requirements=[/^data\/(?:data_sources|datasources|data_source)\/.+\.dart$/,/^data\/repositories\/.+\.dart$/,/^domain\/repositories\/.+\.dart$/,/^presentation\/bloc\/.+\.dart$/,/^presentation\/(screens|pages)\/.+\.dart$/];
 const missing=requirements.filter(r=>!dart.some(p=>r.test(p))).map(r=>r.source);
 return {success:changed.length===0&&unexpected.length===0&&missing.length===0,changed,unexpected,missing};
}
export function summarize(results,arms){
 return arms.map(arm=>{
 const all=results.filter(r=>r.arm===arm), rows=all.filter(r=>r.success!==null);
 const passed=rows.filter(r=>r.success).length;
 const n=rows.length,p=n?passed/n:null,z=1.96;
 const mean=key=>{const xs=rows.map(r=>r[key]).filter(Number.isFinite);return xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null;};
 const latency=mean('latencyMs');
 const times=rows.map(r=>r.latencyMs).filter(Number.isFinite);
 const sd=times.length>1?Math.sqrt(times.reduce((a,b)=>a+(b-latency)**2,0)/(times.length-1)):null;
 const center=n?(p+z*z/(2*n))/(1+z*z/n):null;
 const half=n?z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/(1+z*z/n):null;
 return {arm,n,passed,successRate:p,descriptiveWilson95:n?[Math.max(0,center-half),Math.min(1,center+half)]:null,infrastructureFailures:all.filter(r=>r.infrastructureFailure).length,meanLatencyMs:latency,latencySampleSdMs:sd,meanInputTokens:mean('inputTokens'),meanOutputTokens:mean('outputTokens')};
 });
}
