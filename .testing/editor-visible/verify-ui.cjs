// Real Electron/IPC with disposable Git repositories. Never touches user business tasks.
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {_electron} = require('playwright-core');
const root = path.resolve(__dirname, '../..');
const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-editor-visible-ui-'));
const repo = path.join(fixture, 'repository'), data = path.join(fixture, 'data');
const evidence = path.join(root, 'test-results', process.env.STUDIO_VERIFY_EXECUTABLE ? 'editor-visible-packaged-ui' : 'editor-visible-ui');
async function waitTask(page, id, status) {
  const deadline = Date.now()+45000;
  while (Date.now()<deadline) {
    const task = (await page.evaluate(()=>window.studio.bootstrap())).tasks.find(t=>t.id===id);
    if (task?.status===status) return task;
    if (task?.status==='failed') throw Error(JSON.stringify({error:task.error,failure:task.failure}));
    await new Promise(r=>setTimeout(r,100));
  }
  throw Error('Timed out waiting for '+status);
}
async function main() {
  fs.mkdirSync(path.join(repo,'src'),{recursive:true}); fs.mkdirSync(data,{recursive:true});fs.mkdirSync(evidence,{recursive:true});
  fs.writeFileSync(path.join(repo,'package.json'),'{}');
  fs.writeFileSync(path.join(repo,'src/copy.txt'),'Old copy');
  const git=(...args)=>execFileSync('git',args,{cwd:repo,encoding:'utf8',windowsHide:true}).trim();
  git('init','--initial-branch=main');git('config','user.name','Fixture');git('config','user.email','fixture@example.invalid');git('add','.');git('commit','-m','fixture');
  const base = git('rev-parse','HEAD');
  fs.copyFileSync(path.join(root,'tests/fixtures/fake-codex.js'),path.join(fixture,'fake-codex.js'));
  fs.writeFileSync(path.join(fixture,'control.json'),JSON.stringify({developmentFiles:{'src/copy.txt':'Editor-visible copy'}}));
  fs.mkdirSync(path.join(fixture,'tyflow/shared'),{recursive:true});fs.writeFileSync(path.join(fixture,'tyflow/shared/WORKFLOW.md'),'Fixture only.');fs.writeFileSync(path.join(fixture,'SKILL.md'),'Fixture only.');
  const env={...process.env,STUDIO_UI_TEST:'1',STUDIO_TEST_DATA:data,CODEX_HOME:path.join(fixture,'codex-home')};delete env.ELECTRON_RUN_AS_NODE;
  const executable=process.env.STUDIO_VERIFY_EXECUTABLE;
  if (executable) env.STUDIO_SMOKE='1';else delete env.STUDIO_SMOKE;
  let app; const result={passed:false,packaged:Boolean(executable),businessTaskTouched:false};
  try {
    app=await _electron.launch({executablePath:executable||path.join(root,'node_modules/electron/dist/electron.exe'),args:executable?[]:[root],env,timeout:30000});
    const page=await app.firstWindow();await page.waitForFunction(()=>Boolean(window.studio?.bootstrap));
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.evaluate(async ({repo,fixture})=>{
      const b=await window.studio.bootstrap();await window.studio.saveSettings({...b.settings,
        developer:{name:'Fixture',email:'fixture@example.invalid',defaultProject:'fixture'},
        projects:[{id:'fixture',name:'Fixture',directory:repo,repository:'',auth:'system',username:'',startScript:'start',targetUrl:'http://localhost:8000',defaultBranchMode:'existing'}],
        agent:{command:fixture+'/fake-codex.js',tyflowDirectory:fixture+'/tyflow',testSkill:fixture+'/SKILL.md'},
        notifications:{...b.settings.notifications,enabled:false},updates:{...b.settings.updates,checkOnLaunch:false}});
    },{repo,fixture});
    await page.getByRole('button',{name:'新建任务',exact:true}).click();
    const execution=page.locator('label.field').filter({has:page.locator('span').filter({hasText:/^执行方式$/})}).locator('select');
    const workspace=page.locator('label.field').filter({has:page.locator('span').filter({hasText:/^任务工作区$/})}).locator('select');
    await execution.selectOption('standard');
    assert.equal(await workspace.inputValue(),'current');
    await workspace.selectOption('isolated');
    await execution.selectOption('quick');
    await execution.selectOption('standard');
    assert.equal(await workspace.inputValue(),'current');
    await page.getByRole('tab',{name:'OpenDesign 设计',exact:true}).click();
    assert.equal(await workspace.inputValue(),'current');
    await page.screenshot({path:path.join(evidence,'current-default.png')});
    const task=await page.evaluate(input=>window.studio.saveTask(input),{title:'Isolated editor application fixture',description:'Change copy in src/copy.txt',kind:'bug',size:'small',projectId:'fixture',assetIds:[],branch:{mode:'existing',base:'main',name:'main',version:''},autoTest:false,workspaceMode:'isolated'});
    await page.evaluate(id=>window.studio.taskAction(id,'fix'),task.id);
    const finished=await waitTask(page,task.id,'waiting-review');
    assert.equal(fs.readFileSync(path.join(repo,'src/copy.txt'),'utf8'),'Old copy');
    await page.getByText(task.title,{exact:true}).first().click();
    const applyButton=page.getByRole('button',{name:'应用到原项目（编辑器可见）',exact:true});
    await applyButton.click();
    const confirm=page.getByRole('button',{name:'确认应用到原项目',exact:true});await confirm.waitFor();
    const drawer=page.getByRole('dialog',{name:'应用改动到原项目',exact:true});
    const padding=await drawer.locator('.ant-drawer-body').evaluate(e=>getComputedStyle(e).padding);
    assert.equal(padding,'16px');
    fs.writeFileSync(path.join(repo,'user.txt'),'Uncommitted human work');
    await confirm.click();await page.getByText(/原项目存在未提交修改/).first().waitFor();
    assert.equal(fs.readFileSync(path.join(repo,'src/copy.txt'),'utf8'),'Old copy');
    assert.equal(fs.readFileSync(path.join(repo,'user.txt'),'utf8'),'Uncommitted human work');
    await page.screenshot({path:path.join(evidence,'dirty-source-protected.png')});
    fs.unlinkSync(path.join(repo,'user.txt'));
    await confirm.click();
    const deadline=Date.now()+15000;
    while(Date.now()<deadline && !fs.readFileSync(path.join(repo,'src/copy.txt'),'utf8').includes('Editor-visible'))await new Promise(r=>setTimeout(r,100));
    assert.equal(fs.readFileSync(path.join(repo,'src/copy.txt'),'utf8'),'Editor-visible copy');
    const applied=(await page.evaluate(()=>window.studio.bootstrap())).tasks.find(t=>t.id===task.id);
    assert.equal(applied.status,'waiting-review');assert.equal(applied.delivery,undefined);
    assert.equal(applied.workspace.application.files[0],'src/copy.txt');assert.deepEqual(applied.snapshot,finished.snapshot);
    assert.equal(git('rev-parse','HEAD'),base);assert.equal(git('branch','--show-current'),'main');assert.equal(git('diff','--cached','--name-only'),'');assert(git('status','--porcelain').includes('src/copy.txt'));
    await page.getByText(/改动已应用到原项目，可在编辑器更改区/).waitFor();
    await page.screenshot({path:path.join(evidence,'editor-visible-applied.png')});
    assert.deepEqual(errors,[]);
    Object.assign(result,{passed:true,standardAndDesignDefaultCurrent:true,dirtySourceProtected:true,gitChangesVisible:true,indexAndBranchPreserved:true,drawerPadding:padding,snapshotPreserved:true,noAcceptanceOrPush:true,pageErrors:errors});
  } catch(error) {result.error=error.message;fs.writeFileSync(path.join(evidence,'failure-'+Date.now()+'.json'),JSON.stringify(result,null,2));throw error;}
  finally {await app?.close().catch(()=>{});fs.writeFileSync(path.join(evidence,'result.json'),JSON.stringify(result,null,2));await fs.promises.rm(fixture,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
  console.log(JSON.stringify(result));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
