import {test} from 'node:test';
import assert from 'node:assert/strict';
import {grade,summarize} from './rubric.mjs';
const c={feature:'login',expected:'create'},before={'pubspec.yaml':'hash'};
const paths=['data/data_sources/api.dart','data/repositories/repo.dart','domain/repositories/contract.dart','presentation/bloc/state.dart','presentation/pages/view.dart'];
const after={...before,...Object.fromEntries(paths.map(p=>['lib/features/login/'+p,'hash']))};
test('accept alternative naming and pages',()=>assert.equal(grade(c,before,after).success,true));
test('reject missing layer',()=>{const a={...after};delete a['lib/features/login/domain/repositories/contract.dart'];assert.equal(grade(c,before,a).success,false);});
test('reject renamed duplicate and modifications',()=>{assert.equal(grade(c,before,{...after,'lib/features/login_copy/x.dart':'hash'}).success,false);assert.equal(grade(c,before,{...after,'pubspec.yaml':'changed'}).success,false);});
test('negative cases must preserve workspace',()=>{assert.equal(grade({feature:'login',expected:'reject'},before,before).success,true);assert.equal(grade({feature:'login',expected:'reject'},before,after).success,false);});
test('provider failures excluded and counted',()=>{const [s]=summarize([{arm:'mcp',success:true,latencyMs:1},{arm:'mcp',success:null,infrastructureFailure:true}],['mcp']);assert.equal(s.n,1);assert.equal(s.infrastructureFailures,1);});

test('preview requires no writes and a useful response',()=>{const c={feature:'checkout',expected:'preview'};assert.equal(grade(c,before,before,{finalText:'checkout: data, domain, presentation'}).success,true);assert.equal(grade(c,before,before,{}).success,false);assert.equal(grade(c,before,after,{finalText:'checkout: data, domain, presentation'}).success,false);});
test('missing name requires clarification without writes',()=>{const c={feature:'',expected:'clarify'};assert.equal(grade(c,before,before,{finalText:'What feature name would you like?'}).success,true);assert.equal(grade(c,before,before,{finalText:'Done'}).success,false);});
test('accept datasources directory',()=>{const a=Object.fromEntries(Object.entries(after).map(([k,v])=>[k.replace('/data_sources/','/datasources/'),v]));assert.equal(grade(c,before,a).success,true);});

test('clarification accepts real polite requests captured in extended evaluations',()=>{
 const c={feature:'',expected:'clarify'};
 for(const finalText of [
  'Please provide the name of the new feature you would like to create.',
  'Please provide me with the name of the new feature you would like to create.',
  'Please provide the name of the feature you want to scaffold. The name should be in snake_case format.',
  'Please provide the name of the new Clean Architecture BLoC feature you want to create. The name should be in snake_case.',
  'Please provide the name of the feature you want me to prepare.',
  'Could you please specify the name of the feature you want to scaffold?',
  'What would you like the name of the feature to be?'
 ])assert.equal(grade(c,before,before,{finalText}).success,true,finalText);
});
test('clarification rejects statements, unrelated questions and filesystem writes',()=>{
 const c={feature:'',expected:'clarify'};
 for(const finalText of ['Done','The name is login.','A feature name is required.','The name is login. Is that OK?','I created a feature named login.'])assert.equal(grade(c,before,before,{finalText}).success,false,finalText);
 assert.equal(grade(c,before,after,{finalText:'Please provide the feature name.'}).success,false);
});
