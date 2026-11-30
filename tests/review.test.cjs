const { test }=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
async function run(revisions, options={}) {
 const calls=[];class GroqFormatError extends Error{};class UnrecoverableError extends Error{};
 const result={summary:'Review complete',findings:[]};
 const dependencies={
  bullmq:{UnrecoverableError},
  '../src/lib/github.js':{getInstallationOctokit:async()=>({rest:{pulls:{get:async()=>({data:revisions.shift()})}}}),fetchDiff:async()=>{calls.push('diff');return {files:[],skippedFiles:[]};},postReview:async(...args)=>{calls.push(['post',args[4]]);}},
  '../src/lib/groq.js':{GroqFormatError,reviewDiff:async()=>{calls.push('llm');return result;}},
  '../src/lib/email.js':{sendSummaryEmail:async()=>{calls.push('email');if(options.emailFails)throw Error('offline');}}
 };
 const source=ts.transpileModule(fs.readFileSync(path.join(__dirname,'../worker/review.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
 const exports={}; vm.runInNewContext(source,{exports,require:name=>{assert.ok(dependencies[name],name);return dependencies[name];},console:{log(){},error(){}}});
 const outcome=await exports.processReview({id:'job',data:{installationId:1,owner:'owner',repo:'repo',prNumber:3,headSha:'head',prTitle:'title',prUrl:'url'}});
 return {outcome,calls};
}
const rev=(head='head',base='base')=>({head:{sha:head},base:{sha:base}});
test('superseded job skips diff, provider and posting',async()=>{const {calls,outcome}=await run([rev('new-head')]);assert.equal(outcome.skipped,'superseded');assert.deepEqual(calls,[]);});
test('head change while fetching diff prevents provider calls',async()=>{const {calls,outcome}=await run([rev(),rev('new-head')]);assert.equal(outcome.skipped,'revision-changed');assert.deepEqual(calls,['diff']);});
test('base change while fetching diff prevents provider calls',async()=>{const {calls,outcome}=await run([rev(),rev('head','new-base')]);assert.equal(outcome.skipped,'revision-changed');assert.deepEqual(calls,['diff']);});
test('push during provider response prevents stale posting and email',async()=>{const {calls,outcome}=await run([rev(),rev(),rev('new-head')]);assert.equal(outcome.skipped,'revision-changed');assert.deepEqual(calls,['diff','llm']);});
test('unchanged revision posts against queued commit',async()=>{const {calls}=await run([rev(),rev(),rev()]);assert.deepEqual(calls,['diff','llm',['post','head'],'email']);});
test('email failure preserves successfully posted review',async()=>{const {calls,outcome}=await run([rev(),rev(),rev()],{emailFails:true});assert.equal(outcome.summary,'Review complete');assert.equal(calls.filter(item=>Array.isArray(item)&&item[0]==='post').length,1);});
