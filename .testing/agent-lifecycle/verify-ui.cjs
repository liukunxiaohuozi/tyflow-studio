// Electron/IPC regression with disposable repositories and a silent fixture child.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');const {_electron}=require('playwright-core');
const root=path.resolve(__dirname,'../..'), fixture=fs.mkdtempSync(path.join(os.tmpdir(),'studio-lifecycle-ui-'));
const repo=path.join(fixture,'repository'),data=path.join(fixture,'data');
const evidence=path.join(root,'test-results',process.env.STUDIO_VERIFY_EXECUTABLE?'agent-lifecycle-packaged-ui':'agent-lifecycle-ui');
async function waitTask(page,id,predicate){const end=Date.now()+90000;let last;while(Date.now()<end){const task=(await page.evaluate(()=>window.studio.bootstrap())).tasks.find(t=>t.id===id);last=task;if(task&&predicate(task))return task;if(task?.status==='failed')throw Error(JSON.stringify(task.failure));await new Promise(r=>setTimeout(r,100));}throw Error('Fixture did not reach requested state: '+JSON.stringify({status:last?.status,activity:last?.activity,logs:last?.logs?.slice(-8)}));}
async function main(){
 fs.mkdirSync(repo,{recursive:true});fs.mkdirSync(data,{recursive:true});fs.mkdirSync(evidence,{recursive:true});
 fs.writeFileSync(path.join(repo,'package.json'),'{}');fs.writeFileSync(path.join(repo,'copy.txt'),'Old copy');
 const git=(...args)=>execFileSync('git',args,{cwd:repo,encoding:'utf8',windowsHide:true}).trim();
 git('init','--initial-branch=main');git('config','user.name','Fixture');git('config','user.email','fixture@example.invalid');git('add','.');git('commit','-m','fixture');
 fs.copyFileSync(path.join(root,'tests/fixtures/fake-codex.js'),path.join(fixture,'fake-codex.js'));
 fs.mkdirSync(path.join(fixture,'tyflow/shared'),{recursive:true});fs.writeFileSync(path.join(fixture,'tyflow/shared/WORKFLOW.md'),'Fixture only');fs.writeFileSync(path.join(fixture,'SKILL.md'),'Fixture only');
 require('esbuild').buildSync({entryPoints:[path.join(root,'src/main/store.ts')],bundle:true,platform:'node',format:'cjs',outfile:path.join(fixture,'store.cjs')});
 const settings=require(path.join(fixture,'store.cjs')).initialSettings();
 settings.execution={concurrency:2,previewMode:'single',agentIdleTimeoutMs:1000,agentTimeoutMs:1000};
 settings.notifications.enabled=false;settings.updates.checkOnLaunch=false;
 fs.writeFileSync(path.join(data,'state.json'),JSON.stringify({schemaVersion:1,settings,tasks:[]}));
 fs.writeFileSync(path.join(fixture,'control.json'),JSON.stringify({delay:12000,transientError:'ECONNRESET reconnecting 1/5',completedEvent:true,developmentFiles:{'copy.txt':'Updated copy'}}));
 const env={...process.env,STUDIO_UI_TEST:'1',STUDIO_TEST_DATA:data,CODEX_HOME:path.join(fixture,'codex-home')};delete env.ELECTRON_RUN_AS_NODE;
 const executable=process.env.STUDIO_VERIFY_EXECUTABLE;if(executable)env.STUDIO_SMOKE='1';else delete env.STUDIO_SMOKE;
 let app;const result={passed:false,packaged:Boolean(executable),businessTaskTouched:false};
 try{
  app=await _electron.launch({executablePath:executable||path.join(root,'node_modules/electron/dist/electron.exe'),args:executable?[]:[root],env,timeout:30000});
  const page=await app.firstWindow();await page.waitForFunction(()=>Boolean(window.studio?.bootstrap));const errors=[];page.on('pageerror',e=>errors.push(e.message));
  assert.equal((await page.evaluate(()=>window.studio.bootstrap())).settings.execution.agentIdleTimeoutMs,0,'Legacy idle setting must retire on load');
  assert.equal((await page.evaluate(()=>window.studio.bootstrap())).settings.execution.agentTimeoutMs,0,'Legacy total limit must retire on load');
  await page.evaluate(async({repo,fixture})=>{const b=await window.studio.bootstrap();await window.studio.saveSettings({...b.settings,developer:{name:'Fixture',email:'fixture@example.invalid',defaultProject:'fixture'},projects:[{id:'fixture',name:'Fixture',directory:repo,repository:'',auth:'system',username:'',startScript:'start',targetUrl:'http://localhost:8000',defaultBranchMode:'existing'}],agent:{command:fixture+'/fake-codex.js',tyflowDirectory:fixture+'/tyflow',testSkill:fixture+'/SKILL.md'}});},{repo,fixture});
  await page.getByRole('button',{name:'开发配置',exact:true}).click();await page.getByRole('button',{name:'本地执行',exact:true}).click();
  assert.equal(await page.getByText('Agent 无输出超时（分钟）',{exact:true}).count(),0);
  await page.getByText(/跟随 Codex 执行：不设置无输出或总执行时限/).waitFor();
  const total=page.locator('label.field').filter({has:page.locator('span').filter({hasText:/^Agent 单次执行总时限/})}).locator('input');
  assert.equal(await total.count(),0);await page.screenshot({path:path.join(evidence,'idle-disabled-settings.png')});
  const input={title:'Silent reconnect fixture',description:'Update copy.txt',kind:'bug',size:'small',workflowMode:'quick',workspaceMode:'current',projectId:'fixture',assetIds:[],branch:{mode:'existing',base:'main',name:'main',version:''},autoTest:false};
  const task=await page.evaluate(input=>window.studio.saveTask(input),input);
  await page.getByRole('button',{name:'工作台',exact:true}).click();await page.getByText(input.title,{exact:true}).first().click();
  await page.evaluate(id=>window.studio.taskAction(id,'fix'),task.id);
  const running=await waitTask(page,task.id,t=>t.status==='developing'&&t.activity?.idleTimeoutMs===0);
  await page.getByRole('status').filter({hasText:'无输出仅提示，不自动停止'}).waitFor();
  assert.equal(await page.getByText(/无输出超时 180s/).count(),0);
  await page.screenshot({path:path.join(evidence,'waiting-without-idle-deadline.png')});
  const completed=await waitTask(page,task.id,t=>t.status==='waiting-review');assert.equal(completed.failure,undefined);assert.equal(completed.delivery,undefined);
  assert.equal(fs.readFileSync(path.join(repo,'copy.txt'),'utf8'),'Updated copy');
  const calls=()=>fs.readFileSync(path.join(fixture,'calls.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
  assert.equal(calls().length,1);assert.equal(running.activity.idleTimeoutMs,0);assert.ok(completed.logs.some(line=>line.message.includes('reconnecting 1/5')));
  fs.writeFileSync(path.join(fixture,'control.json'),JSON.stringify({delay:15000}));
  const paused=await page.evaluate(input=>window.studio.saveTask(input),{...input,title:'Manual pause while quiet'});
  await page.evaluate(id=>window.studio.taskAction(id,'fix',{allowDirty:true}),paused.id);
  await waitTask(page,paused.id,t=>t.status==='developing'&&t.activity?.idleTimeoutMs===0);
  await page.evaluate(id=>window.studio.taskAction(id,'pause'),paused.id);
  const stopped=await waitTask(page,paused.id,t=>t.status==='stopped');
  assert.equal(stopped.error,undefined);if(stopped.failure)assert.equal(stopped.failure.category,'interrupted');
  assert.deepEqual(errors,[]);
  Object.assign(result,{passed:true,legacy180SettingRetired:true,idleControlRemoved:true,totalDeadlineRemoved:true,waitingStatusVisible:true,silentProcessCompletedOnce:true,manualPauseWorks:true,pageErrors:errors});
 }catch(error){result.error=error.message;fs.writeFileSync(path.join(evidence,'failure-'+Date.now()+'.json'),JSON.stringify(result,null,2));throw error;}
 finally{await app?.close().catch(()=>{});fs.writeFileSync(path.join(evidence,'result.json'),JSON.stringify(result,null,2));await fs.promises.rm(fixture,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
 console.log(JSON.stringify(result));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
