const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {_electron} = require('playwright-core');
const root=path.resolve(__dirname,'../..');
const fixture=fs.mkdtempSync(path.join(os.tmpdir(),'studio-development-ui-'));
const repo=path.join(fixture,'repository'), data=path.join(fixture,'data');
const output=path.join(root,'test-results/development-checks-replay-ui');
const executable=process.env.STUDIO_VERIFY_EXECUTABLE;
const realReports=JSON.parse(fs.readFileSync(path.join(root,'tests/fixtures/development-lint-replay.json'),'utf8'));
async function waitTask(page,id,status){
  const started=Date.now();
  while(Date.now()-started<45000){const t=(await page.evaluate(()=>window.studio.bootstrap())).tasks.find(t=>t.id===id);if(t?.status===status)return t;await new Promise(r=>setTimeout(r,100));}
  throw new Error('Timed out awaiting '+status);
}
async function main(){
  fs.mkdirSync(path.join(repo,'src'),{recursive:true});fs.mkdirSync(data,{recursive:true});fs.mkdirSync(output,{recursive:true});
  fs.writeFileSync(path.join(repo,'package.json'),'{}');fs.writeFileSync(path.join(repo,'.gitignore'),'node_modules/\n');
  const source='switch (mode) {\ncase 1:\n  const legacy = 1;\n  break;\n}\n';
  fs.writeFileSync(path.join(repo,'src/logic.js'),source);
  fs.writeFileSync(path.join(repo,'eslint.config.cjs'),'module.exports=[{rules:{"no-case-declarations":"error"}}];');
  fs.mkdirSync(path.join(repo,'node_modules/eslint'),{recursive:true});
  fs.writeFileSync(path.join(repo,'node_modules/eslint/index.cjs'),`module.exports=require(${JSON.stringify(require.resolve('eslint'))});`);
  fs.writeFileSync(path.join(repo,'node_modules/eslint/package.json'),JSON.stringify({main:'index.cjs',version:JSON.parse(fs.readFileSync(require.resolve('eslint/package.json'),'utf8')).version}));
  const git=(...args)=>execFileSync('git',args,{cwd:repo,windowsHide:true,stdio:'pipe',encoding:'utf8'}).trim();
  git('init','--quiet','--initial-branch=main');git('add','.');git('-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','--quiet','-m','fixture');
  fs.copyFileSync(path.join(root,'tests/fixtures/fake-codex.js'),path.join(fixture,'fake-codex.js'));
  fs.writeFileSync(path.join(fixture,'SKILL.md'),'Fixture only.');fs.mkdirSync(path.join(fixture,'tyflow/shared'),{recursive:true});fs.writeFileSync(path.join(fixture,'tyflow/shared/WORKFLOW.md'),'Fixture workflow.');
  const configure=c=>fs.writeFileSync(path.join(fixture,'control.json'),JSON.stringify(c));
  configure({developmentFiles:{'src/logic.js':'// fixed\n'+source},result:{summary:'saved without proof',checks:[{name:'syntax',purpose:'quality',state:'passed',detail:'syntax only'}]}});
  const env={...process.env,STUDIO_UI_TEST:'1',STUDIO_TEST_DATA:data,CODEX_HOME:path.join(fixture,'codex-home')};delete env.ELECTRON_RUN_AS_NODE;if(executable)env.STUDIO_SMOKE='1';else delete env.STUDIO_SMOKE;
  let app;const result={passed:false,packaged:Boolean(executable),businessTaskTouched:false};
  try{
    app=await _electron.launch({executablePath:executable||path.join(root,'node_modules/electron/dist/electron.exe'),args:executable?[]:[root],env,timeout:30000});
    const page=await app.firstWindow();await page.waitForFunction(()=>Boolean(window.studio?.bootstrap));
    await page.evaluate(async({repo,fixture})=>{const b=await window.studio.bootstrap();await window.studio.saveSettings({...b.settings,developer:{name:'Fixture',email:'fixture@example.invalid',defaultProject:'fixture'},projects:[{id:'fixture',name:'Fixture',directory:repo,repository:'',auth:'system',username:'',startScript:'start',targetUrl:'http://localhost:8000',defaultBranchMode:'existing'}],agent:{command:fixture+'/fake-codex.js',tyflowDirectory:fixture+'/tyflow',testSkill:fixture+'/SKILL.md'},notifications:{...b.settings.notifications,enabled:false},updates:{...b.settings.updates,checkOnLaunch:false}});},{repo,fixture});
    const input={title:'Development completion fixture',description:'Preserve fixture behavior',kind:'text',size:'small',projectId:'fixture',assetIds:[],branch:{mode:'existing',base:'main',name:'main',version:''},autoTest:false,workflowMode:'quick',workspaceMode:'current'};
    const task=await page.evaluate(input=>window.studio.saveTask(input),input);
    await page.evaluate(id=>window.studio.taskAction(id,'fix'),task.id);
    const incomplete=await waitTask(page,task.id,'failed');assert.equal(incomplete.failure.code,'DEVELOPMENT_VALIDATION_INCOMPLETE');
    await page.getByText(input.title,{exact:true}).first().click();
    await page.getByRole('button',{name:'重新执行开发检查',exact:true}).waitFor();
    assert((await page.getByText('开发验证未完成',{exact:true}).count())>0);
    const rejected=await page.evaluate(async id=>{try{await window.studio.taskAction(id,'accept');return false;}catch{return true;}},task.id);assert(rejected);
    await page.screenshot({path:path.join(output,'development-incomplete.png')});
    const checkIds=incomplete.snapshot.plan.requirements.map(r=>r.id);
    const regression={name:'requirement assertion',purpose:'regression',state:'passed',detail:'fixture independently expected behavior',covers:checkIds,evidence:[{kind:'command',command:'node fixture-assertion.cjs',exitCode:0,summary:'asserted expected fixture outcome'}]};
    configure({result:{summary:'focused proof complete',checks:[regression,realReports[1],{name:'manual browser acceptance',purpose:'manual',state:'unexecuted',detail:'explicitly deferred human acceptance'}]}});
    await page.getByRole('button',{name:'重新执行开发检查',exact:true}).click();
    const completed=await waitTask(page,task.id,'waiting-review');
    assert.equal(completed.checks.find(c=>c.name===realReports[1].name).state,'failed');assert.equal(completed.checks.find(c=>c.name===realReports[1].name).historical.count,1);
    await page.getByText('历史问题',{exact:true}).waitFor();assert((await page.getByText('开发完成，待验收',{exact:true}).count())>0);
    assert.equal(fs.readFileSync(path.join(repo,'src/logic.js'),'utf8'),'// fixed\n'+source);
    await page.screenshot({path:path.join(output,'completed-with-history.png')});
    const calls=fs.readFileSync(path.join(fixture,'calls.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
    assert.deepEqual(calls.map(c=>c.stage),['development','development']);assert(calls[1].prompt.includes('DEVELOPMENT CHECKS ONLY'));
    configure({result:{summary:'genuine failure',checks:[{name:'regression assertion mismatch',purpose:'regression',state:'failed',detail:'controlled mismatch'}]}});
    const failedTask=await page.evaluate(input=>window.studio.saveTask(input),{...input,title:'Genuine failure fixture'});
    await page.evaluate(id=>window.studio.taskAction(id,'fix',{allowDirty:true}),failedTask.id);
    const failed=await waitTask(page,failedTask.id,'failed');assert.equal(failed.failure.code,'DEVELOPMENT_CHECK_FAILED');assert(failed.error.includes('regression assertion mismatch'));
    await page.getByText('Genuine failure fixture',{exact:true}).first().click();await page.screenshot({path:path.join(output,'genuine-failure.png')});

    configure({result:{summary:'inline real-world lint report',checks:[regression,realReports[0]]}});
    const inlineTask=await page.evaluate(input=>window.studio.saveTask(input),{...input,title:'Inline lint command recovery'});
    await page.evaluate(id=>window.studio.taskAction(id,'fix',{allowDirty:true}),inlineTask.id);
    const inline=await waitTask(page,inlineTask.id,'waiting-review');
    assert.equal(inline.checks.find(c=>c.name===realReports[0].name).historical.count,1);
    const originalSource=fs.readFileSync(path.join(repo,'src/logic.js'),'utf8');
    fs.appendFileSync(path.join(repo,'src/logic.js'),'// evidence invalidated\\n');
    const denied=await page.evaluate(async id=>{try{await window.studio.taskAction(id,'start');return false;}catch{return true;}},inlineTask.id);
    assert(denied);assert.equal((await waitTask(page,inlineTask.id,'failed')).failure.code,'DEVELOPMENT_EVIDENCE_INVALID');
    fs.writeFileSync(path.join(repo,'src/logic.js'),originalSource);
    await page.evaluate(id=>window.studio.taskAction(id,'retry',{developmentChecksOnly:true}),inlineTask.id);
    await waitTask(page,inlineTask.id,'waiting-review');
    const callCount=fs.readFileSync(path.join(fixture,'calls.jsonl'),'utf8').trim().split('\\n').length;
    await app.close();
    app=await _electron.launch({executablePath:executable||path.join(root,'node_modules/electron/dist/electron.exe'),args:executable?[]:[root],env,timeout:30000});
    const reopened=await app.firstWindow();await reopened.waitForFunction(()=>Boolean(window.studio?.bootstrap));
    const persisted=(await reopened.evaluate(()=>window.studio.bootstrap())).tasks.find(t=>t.id===inlineTask.id);
    assert.equal(persisted.status,'waiting-review');assert.equal(persisted.checks.find(c=>c.name===realReports[0].name).historical.count,1);
    assert.equal(fs.readFileSync(path.join(fixture,'calls.jsonl'),'utf8').trim().split('\\n').length,callCount,'reopen must not replay tasks');
    await reopened.getByText('Inline lint command recovery',{exact:true}).first().click();await reopened.getByText('历史问题',{exact:true}).waitFor();
    await reopened.screenshot({path:path.join(output,'persisted-history.png')});
    if(executable){
      const reset=(await reopened.evaluate(()=>window.studio.bootstrap())).settings;
      assert(reset.projects.every(p=>p.directory===path.join(data,'unconfigured-fixture')),'Packaged smoke safety must remain enabled');
      await reopened.evaluate(async directory=>{const b=await window.studio.bootstrap();await window.studio.saveSettings({...b.settings,projects:b.settings.projects.map(p=>({...p,directory}))});},repo);
    }
    fs.renameSync(path.join(repo,'node_modules/eslint'),path.join(repo,'node_modules/eslint-disabled'));
    configure({result:{summary:'missing local lint tool',checks:[regression,realReports[1]]}});
    const missingTask=await reopened.evaluate(input=>window.studio.saveTask(input),{...input,title:'Tool unavailable is incomplete'});
    await reopened.evaluate(id=>window.studio.taskAction(id,'fix',{allowDirty:true}),missingTask.id);
    const missing=await waitTask(reopened,missingTask.id,'failed');assert.equal(missing.failure.code,'DEVELOPMENT_VALIDATION_INCOMPLETE');
    assert.equal(missing.checks.find(c=>c.name===realReports[1].name).state,'blocked');
    await reopened.getByText('Tool unavailable is incomplete',{exact:true}).first().click();
    await reopened.getByText('开发验证未完成',{exact:true}).first().waitFor();
    await reopened.screenshot({path:path.join(output,'tool-incomplete.png')});
    result.additionalChecks=['actual no-command and inline-report formats','start rejects stale proof','check-only recovery after source restoration','proof persists across client restart','restart does not replay Agent','missing tool remains incomplete'];
    result.passed=true;result.checks=['syntax-only cannot complete','failed task cannot accept','checks-only recovery retains code','same-environment real ESLint comparison','historical warning retains failure','real failure remains blocking','no assessment/test/browser invocation'];
  }catch(e){result.error=e.message;throw e;}finally{await app?.close().catch(()=>{});fs.writeFileSync(path.join(output,'result.json'),JSON.stringify(result,null,2));}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
