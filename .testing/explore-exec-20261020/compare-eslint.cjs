const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const workspace = JSON.parse(fs.readFileSync(path.join(__dirname,'prepared-workspace.json'),'utf8')).workspace;
const relative = 'src/pages/Alarm/Policy/Edit/components/PolicyStandardConfig.tsx';
const filename = path.join(workspace.directory, relative);
const digest = text => createHash('sha256').update(text).digest('hex');
async function main() {
  const localRequire = createRequire(path.join(workspace.directory,'package.json'));
  const { ESLint } = localRequire('eslint');
  const eslint = new ESLint({ cwd: workspace.directory, fix: false, cache: false });
  const original = execFileSync('git',['show',workspace.baseCommit + ':' + relative],{cwd:workspace.directory,windowsHide:true,encoding:'utf8',maxBuffer:2e6});
  const modified = fs.readFileSync(filename,'utf8');
  const normalize = (result,text) => result.messages.map(m => ({ ruleId:m.ruleId,severity:m.severity,message:m.message,nodeType:m.nodeType,line:m.line,column:m.column,sourceLine:text.split(/\r?\n/)[m.line-1]?.trim() }));
  const [before] = await eslint.lintText(original,{filePath:filename});
  const [after] = await eslint.lintText(modified,{filePath:filename});
  const a = normalize(before,original), b = normalize(after,modified);
  const signatures = list => list.map(({line,...m})=>JSON.stringify(m)).sort();
  const same = JSON.stringify(signatures(a)) === JSON.stringify(signatures(b));
  const unchanged = digest(fs.readFileSync(filename)) === digest(modified);
  const report = { baselineCommit:workspace.baseCommit, file:relative, beforeErrors:before.errorCount,afterErrors:after.errorCount,beforeWarnings:before.warningCount,afterWarnings:after.warningCount,sameDiagnosticMultisetIgnoringLineShift:same,modifiedFileUnchangedByProbe:unchanged,before:a,after:b };
  fs.writeFileSync(path.join(__dirname,'eslint-before-after.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify({ ...report,before:undefined,after:undefined },null,2));
  if (!unchanged) throw new Error('Diagnostic probe altered business file');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
