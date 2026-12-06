// Read user state/source only; generated evidence is in a fresh isolated directory.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process'),{createRequire}=require('node:module');
const root=path.resolve(__dirname,'../..');
const run=fs.mkdtempSync(path.join(os.tmpdir(),'studio-real-lint-replay-'));
require('esbuild').buildSync({entryPoints:[path.join(root,'src/main/development-checks.ts')],outfile:path.join(run,'checks.cjs'),bundle:true,platform:'node',format:'cjs',external:['electron']});
require('esbuild').buildSync({entryPoints:[path.join(root,'src/main/evidence.ts')],outfile:path.join(run,'evidence.cjs'),bundle:true,platform:'node',format:'cjs',external:['electron']});
const checks=require(path.join(run,'checks.cjs')),{EvidenceStore}=require(path.join(run,'evidence.cjs'));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
async function main(){
 const stateFile='C:/Users/tingyun/AppData/Roaming/TingYun Studio/state.json';
 const stateBefore=fs.readFileSync(stateFile);
 const task=JSON.parse(stateBefore).tasks.find(t=>t.id==='ac01ddc6-d45a-489c-a3e1-5328305a1744');
 assert(task?.snapshot);
 const dir=task.snapshot.project.directory;
 const git=(...args)=>execFileSync('git',args,{cwd:dir,windowsHide:true,encoding:'utf8'}).trim();
 const changed=git('diff','--name-only',task.snapshot.baseCommit).split(/\r?\n/).filter(Boolean);
 const beforeHashes=Object.fromEntries(changed.map(f=>[f,hash(fs.readFileSync(path.join(dir,f)))]));
 const formats=JSON.parse(fs.readFileSync(path.join(root,'tests/fixtures/development-lint-replay.json')));
 for(const format of formats){const actual=task.runs.flatMap(r=>r.checks??[]).find(c=>c.name===format.name&&c.detail===format.detail);assert.deepEqual(actual,format,'Captured fixture must match an actual stored failed-run result');}
 const result=await checks.reconcileHistoricalLint({task,checks:formats,changedFiles:changed,identityBefore:checks.qualityEnvironmentIdentity(dir),evidence:new EvidenceStore(run,v=>v),signal:new AbortController().signal,preferredCommand:''});
 assert.equal(result.length,2);
 for(const check of result){assert.equal(check.state,'failed');assert.equal(check.historical?.count,17,check.detail);}
 // Independent business expectation from confirmed metric-retention defect.
 // Execute the real handler with a mock form, not the browser or a copied implementation.
 const file='src/pages/Alarm/Policy/Edit/components/PolicyStandardConfig.tsx';
 const current=fs.readFileSync(path.join(dir,file),'utf8'),baseline=git('show',task.snapshot.baseCommit+':'+file);
 const ts=createRequire(path.join(dir,'package.json'))('typescript'),vm=require('node:vm');
 function handler(source,state,vip){
  const enumText=source.match(/export enum CheckMode\s*\{[\s\S]*?\n\}/)?.[0],fn=source.match(/const onModeChange = \(value: number\) => \{[\s\S]*?\n  \};/)?.[0];assert(enumText&&fn,'Real handler source extraction');
  const ctx={form:{getFieldValue:k=>state[k],setFieldsValue:v=>Object.assign(state,v)},previewRequestIdRef:{current:0},setIsClickedPreview:()=>{},setIsUpdating:()=>{},setPreviewDataSources:()=>{},isVip:vip,DefaultAiModel:999,alarmEventList:[{value:'event'}],exports:{}};
  vm.createContext(ctx);vm.runInContext(ts.transpileModule(enumText+'\n'+fn+'\nglobalThis.run=onModeChange;globalThis.modes=CheckMode;',{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,ctx,{timeout:1000});return ctx;
 }
 const expected=[{conditionIndex:'A',metric:{value:'system.linux.cpu.load_1m',label:'CPU 1-minute load'},metricName:'system.linux.cpu.load_1m',aggregation:'AVG'},{conditionIndex:'B',metric:{value:'system.cpu.util',label:'CPU usage'},metricName:'system.cpu.util',aggregation:'MAX'}];
 const plain=v=>JSON.parse(JSON.stringify(v));let transitions=0;
 for(const vip of [false,true]){const state={triggerConditions:plain(expected)},ctx=handler(current,state,vip);for(const mode of ['DYNAMIC','STATIC','AI','DYNAMIC']){ctx.run(ctx.modes[mode]);assert.equal(state.triggerConditions.length,2);state.triggerConditions.forEach((row,i)=>{assert.deepEqual(plain(row.metric),expected[i].metric);assert.equal(row.metricName,expected[i].metricName);assert.equal(row.aggregation,expected[i].aggregation);});transitions++;}}
 const controlState={triggerConditions:plain(expected)},control=handler(baseline,controlState,false);control.run(control.modes.DYNAMIC);assert.throws(()=>assert.deepEqual(plain(controlState.triggerConditions[0].metric),expected[0].metric));
 const regression={name:'Real source metric retention assertion',purpose:'regression',state:'passed',detail:'8 transitions against real handler; frozen baseline reproduces loss',covers:['BUG-REQ-001'],evidence:[{kind:'command',command:'node .testing/development-checks-replay/real-replay.cjs',exitCode:0,summary:'8 transitions preserve both metrics and display names; old source fails same oracle'}]};
 assert.equal(checks.evaluateDevelopmentChecks([regression,...result],['BUG-REQ-001']).outcome,'completed');
 const afterHashes=Object.fromEntries(changed.map(f=>[f,hash(fs.readFileSync(path.join(dir,f)))]));assert.deepEqual(afterHashes,beforeHashes);assert.equal(hash(fs.readFileSync(stateFile)),hash(stateBefore));
 const report={passed:true,mode:'real-project-read-only',workspace:dir,baseCommit:task.snapshot.baseCommit,changedFiles:changed,transitions,controlDetectedOriginalBug:true,historyCounts:result.map(c=>c.historical.count),stateUntouched:true,sourceUntouched:true,browserAcceptance:false,evidenceDirectory:run,checks:result,sourceHashes:afterHashes};
 fs.mkdirSync(path.join(root,'test-results/development-checks-replay'),{recursive:true});fs.writeFileSync(path.join(root,'test-results/development-checks-replay/real-project.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify({...report,checks:undefined}));
}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
