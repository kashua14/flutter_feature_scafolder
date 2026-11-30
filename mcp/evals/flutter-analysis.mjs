import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
const exec=promisify(execFile);
export async function analyzeFixture(root){
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/(KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL)/i.test(k)));
 try{
  await exec('flutter',['pub','get','--offline'],{cwd:root,env,timeout:60000,maxBuffer:1024*1024});
 }catch(e){return {status:'infrastructure-error',detail:String(e.message).slice(0,500)};}
 try{
  await exec('flutter',['analyze','--no-pub','--no-fatal-infos','--no-fatal-warnings'],{cwd:root,env,timeout:60000,maxBuffer:1024*1024});
  return {status:'passed'};
 }catch(e){return {status:typeof e.code==='number'?'failed':'infrastructure-error',detail:String(e.stdout||e.message).slice(0,4000)};}
}
