const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'), output=path.join(root,'test-results/editor-visible');
fs.mkdirSync(output,{recursive:true});
const read=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
const full=read('test-results/editor-visible-full-frozen.json');
const ui=read('test-results/editor-visible-packaged-ui/result.json');
const quick=read('test-results/quick-flow-0.3.17-packaged-ui/result.json');
const pkg=read('test-results/local-0.3.17-package-source.json');
const snapshot=read('.testing/editor-visible/source-final-snapshot.json');
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const standards=[
 'C:/Users/tingyun/Desktop/project/web-skills/tyflow/baseline/观云 知识库/knowledge-base-entry.md',
 'C:/Users/tingyun/Desktop/project/web-skills/tyflow/baseline/观云 知识库/engineering/quality-and-delivery.md'
].map(file=>({path:file,sha256:hash(fs.readFileSync(file)),applicability:'React/Electron project patterns override generic Umi conventions; i18n, tests and evidence apply.'}));
const plan={runId:'editor-visible-0.3.17-20261020',riskLevel:'R3',profile:'change',spec:'.testing/editor-visible/PLAN.md',oracle:'User explicitly requests original-checkout edits visible in editor Git changes, preserving opt-in parallel worktrees.',sourceSnapshot:hash(JSON.stringify(snapshot.files)),required:['full Jest suite','lint','typecheck','production build','i18n scan','packaged Electron defaults/application/error UI','already-open browser hot reload','package/source/embedded integrity','human review before broad release'],exclusions:['No automatic application of the real Explore task','No commit/push/release','macOS execution/signing not validated on Windows','File-content copy-back is not a general Git merge or metadata/permission synchronizer']};
fs.writeFileSync(path.join(output,'execution-plan.json'),JSON.stringify(plan,null,2));
fs.writeFileSync(path.join(output,'execution-plan.sha256'),hash(JSON.stringify(plan))+'\n');
fs.writeFileSync(path.join(output,'standards-snapshot.json'),JSON.stringify(standards,null,2));
const review={riskLevel:'R3',reviewMode:'lightweight local source review plus deterministic boundary tests; not independent human approval',findings:[],humanReview:{status:'PENDING'},reviewed:['Source/owned-worktree identity and regular-file containment','Clean original and base-content preflight; existing source preserved on conflict','Read-back of added/updated/deleted/binary/CRLF content; branch/HEAD/index unchanged','Bounded contents, readonly Git subprocesses, private backup and rollback','Queue reservation and duplicate/changed-check rejection','Existing drawers, busy/error recovery and i18n','No automatic source write, commit/push or acceptance']};
fs.writeFileSync(path.join(output,'code-review.json'),JSON.stringify(review,null,2));
const localPass=full.success&&full.numFailedTests===0&&ui.passed&&quick.passed&&pkg.passed;
const result={localVerification:localPass?'VERIFIED':'FAILED',releaseConclusion:localPass?'INCOMPLETE':'FAILED',releaseRecommendation:localPass?'REVIEW_REQUIRED':'NO_GO',humanReview:'PENDING',version:'0.3.17',tests:{suites:full.numPassedTestSuites,passed:full.numPassedTests,skipped:full.numPendingTests,failed:full.numFailedTests,total:full.numTotalTests},ui,quick,package:pkg,realBusinessTaskApplied:false,remotePublished:false};
fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(result,null,2));
const gate={schemaVersion:1,runId:plan.runId,projectId:'tyflow-studio',profile:'change',riskLevel:'R3',humanReviewRequired:true,humanReview:{status:'PENDING'},findings:[{ruleId:'B-09',status:localPass?'PASS':'FAIL',introduced:true,touchedAndWorsened:false,summary:'Original-checkout writes are explicit, read back, idempotent and guarded; branch/index/HEAD unchanged.',evidenceRefs:['test-results/editor-visible-full-frozen.json','test-results/editor-visible-packaged-ui/result.json']}],codeReview:{findings:[]}};
fs.writeFileSync(path.join(output,'gate-input.json'),JSON.stringify(gate,null,2));
console.log(JSON.stringify({localVerification:result.localVerification,tests:result.tests,humanReview:result.humanReview}));
if(!localPass)process.exitCode=1;
