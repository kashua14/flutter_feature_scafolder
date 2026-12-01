// Offline re-evaluation of archived V4 clarification outcomes only.
// Preserve original artifact; write derived results to a separate file via stdout.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {requestsFeatureName,summarize} from './rubric.mjs';
import {qualityGate} from './metrics.mjs';
const source=process.argv[2];
if(!source)throw Error('Usage: node evals/regrade-clarification.mjs <archived-results.json>');
const bytes=readFileSync(source),data=JSON.parse(bytes);
if(data.protocolVersion!==4||!['smoke','extended'].includes(data.suite)||!Array.isArray(data.results))throw Error('Expected V4 archived results');
const cases=JSON.parse(readFileSync(new URL(data.suite==='extended'?'./cases-v4.json':'./cases.json',import.meta.url),'utf8'));
const caseMap=new Map(cases.map(c=>[c.id,c]));
const changes=[];
const results=data.results.map(r=>{
 if(caseMap.get(r.caseId)?.expected!==r.expected)throw Error('Case mismatch: '+r.caseId);
 if(r.expected!=='clarify'||r.error||r.infrastructureFailure||r.success===null)return r;
 if(!Array.isArray(r.changed)||!Array.isArray(r.unexpected))throw Error('Missing filesystem evidence');
 const responseCheck=requestsFeatureName(r.finalText);
 const success=!r.changed.length&&!r.unexpected.length&&responseCheck;
 if(success!==r.success)changes.push({caseId:r.caseId,arm:r.arm,trial:r.trial,originalSuccess:r.success,regradedSuccess:success});
 return {...r,originalSuccess:r.success,responseCheck,success};
});
console.log(JSON.stringify({...data,regrade:{rubric:'v4-clarification-revision-1',sourceSha256:createHash('sha256').update(bytes).digest('hex'),changes},summary:summarize(results,['baseline','mcp','mcp-skill']),qualityGate:qualityGate(results,data.caseCount,data.repeats),results},null,2));
