// Audit-only probes against the production provider. Disposable repositories only.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const esbuild = require('esbuild');
const root = path.resolve(__dirname, '../..');
const compiled = path.join(__dirname, 'provider-probe.cjs');
esbuild.buildSync({stdin:{contents:'export {SkillTestProvider} from "./src/main/providers/test"; export {requiredTestBrowsers} from "./src/shared/browser-test";',resolveDir:root,loader:'ts'},bundle:true,platform:'node',format:'cjs',outfile:compiled});
const { SkillTestProvider, requiredTestBrowsers } = require(compiled);
const digest = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
async function runProbe(name, code) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-audit-test-'));
  const git = (...args) => execFileSync('git', args, {cwd:dir,windowsHide:true,stdio:['ignore','pipe','pipe']}).toString().trim();
  const logs = [], checkpoints = [];
  try {
    git('init','--initial-branch=main');
    fs.writeFileSync(path.join(dir,'business.js'), 'module.exports = "initial";\n');
    fs.writeFileSync(path.join(dir,'probe.cjs'), code);
    fs.writeFileSync(path.join(dir,'SKILL.md'), '# Disposable test fixture\n');
    fs.writeFileSync(path.join(dir,'package.json'), JSON.stringify({name:'disposable-studio-audit',version:'1.0.0',scripts:{test:'node probe.cjs'}}));
    git('add','.');
    git('-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-m','fixture');
    const baseCommit = git('rev-parse','HEAD');
    const initial = digest(path.join(dir,'business.js'));
    const task = {id:name,projectId:'fixture',workflowMode:'quick',autoTest:false,checks:[],logs:[],snapshot:{baseCommit,project:{id:'fixture',name:'Fixture',directory:dir},plan:{summary:'fixture',requirements:[],planSteps:[],testCases:[],steps:[],risks:[],blockers:[]}}};
    const host = {
      settings:()=>({agent:{testSkill:path.join(dir,'SKILL.md'),command:process.execPath},projects:[]}),
      assertSnapshot:async()=>({scripts:['test']}),
      workspaceFileState:async()=>({'business.js':digest(path.join(dir,'business.js'))}),
      sourceSnapshot:async()=>digest(path.join(dir,'business.js')),
      planHash:()=> 'fixture-plan',contextHash:()=> 'fixture-context',context:()=>'',
      workflow:{cached:()=>undefined,invalidate:()=>{}},
      checkpoint:async(_task,id,_label,_category,_signal,_key,work)=>{checkpoints.push(id);return work();},
      log:(_task,_stage,message,level='info')=>logs.push({message,level}),
      publish:()=>{},safe:String,agent:async()=>{throw Error('No Agent should be invoked for an empty-case engineering probe');},
    };
    let error;
    try { await new SkillTestProvider(host).verify(task,new AbortController().signal); }
    catch(e) { error={code:e.code ?? null,message:String(e.message).slice(0,600)}; }
    return {name,error:error ?? null,businessChanged:initial!==digest(path.join(dir,'business.js')),policyGuardExecuted:checkpoints.includes('test:policy'),checkpoints,checks:task.checks,logs};
  } finally {
    await fs.promises.rm(dir,{recursive:true,force:true,maxRetries:8,retryDelay:200});
  }
}
(async()=>{
  const failedMutation=await runProbe('failed-command-mutates-business','require("node:fs").writeFileSync("business.js", "changed by failing script");process.exitCode=23;');
  assert.equal(failedMutation.businessChanged,true);
  assert.equal(failedMutation.policyGuardExecuted,false);
  assert.notEqual(failedMutation.error?.code,'TEST_CHANGED_BUSINESS');
  const successfulMutation=await runProbe('successful-command-mutates-business','require("node:fs").writeFileSync("business.js", "changed by successful script");');
  assert.equal(successfulMutation.error?.code,'TEST_CHANGED_BUSINESS');
  const passingStderr=await runProbe('successful-command-on-stderr','console.error("Tests: 35 passed, 35 total");');
  assert.equal(passingStderr.error,null);
  assert(passingStderr.logs.some(x=>x.level==='error'&&x.message.includes('35 passed')));
  const staticPlan={testCases:[{title:'静态源码检查保存文案',steps:['只读取源文件，不启动浏览器'],expected:'文案字符串与需求相同'}]};
  const excludedFirefox={testCases:[{title:'静态检查',steps:['不需要 Chrome 或 Firefox，不做浏览器测试'],expected:'源码断言通过'}]};
  const browsers={staticSourceOnly:requiredTestBrowsers(staticPlan),explicitlyExcludedBrowsers:requiredTestBrowsers(excludedFirefox)};
  assert.deepEqual(browsers.staticSourceOnly,['chrome']);
  assert.deepEqual(browsers.explicitlyExcludedBrowsers,['chrome','firefox']);
  const report={auditProbesCompleted:true,productionSourceEdited:false,businessProjectTouched:false,failedMutation,successfulMutation,passingStderr,browsers};
  fs.writeFileSync(path.join(__dirname,'test-entry-probes.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
