// Finalize the owned, not-yet-activated candidate after the last gate review.
// Electron/runtime/dependencies are unchanged; replace only generated app content.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const asar=require('@electron/asar');
const root=path.resolve(__dirname,'../..');
const resources=path.join(root,'release/build-0.3.15-local-development-checks-20261020/win-unpacked/resources');
const archive=path.join(resources,'app.asar');
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
async function main(){
  if(JSON.parse(fs.readFileSync(path.join(resources,'studio-version.json'),'utf8')).version!=='0.3.15')throw new Error('Wrong candidate');
  if(JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version!=='0.3.15')throw new Error('Wrong source version');
  const backup=path.join(__dirname,'app-before-final-gates.asar');if(fs.existsSync(backup))throw new Error('Already finalized; do not replace again');
  const stage=fs.mkdtempSync(path.join(os.tmpdir(),'studio-final-asar-'));
  asar.extractAll(archive,stage);
  fs.cpSync(path.join(root,'dist'),path.join(stage,'dist'),{recursive:true});
  fs.copyFileSync(path.join(root,'package.json'),path.join(stage,'package.json'));
  const next=path.join(__dirname,'app-final.asar');
  await asar.createPackageWithOptions(stage,next,{unpackDir:'node_modules/playwright-core'});
  const nextUnpacked=next+'.unpacked';if(fs.existsSync(nextUnpacked))fs.cpSync(nextUnpacked,archive+'.unpacked',{recursive:true});
  fs.renameSync(archive,backup);fs.renameSync(next,archive);asar.uncacheAll();
  const files=[];const visit=(dir)=>{for(const e of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,e.name);if(e.isDirectory())visit(file);else files.push(file);}};visit(path.join(root,'dist'));
  const checks=files.map(file=>{const name=path.relative(root,file).replace(/\\/g,'/');return {file:name,matched:digest(fs.readFileSync(file))===digest(asar.extractFile(archive,name))};});
  const pkg=JSON.parse(asar.extractFile(archive,'package.json').toString());
  const report={passed:checks.every(c=>c.matched)&&pkg.version==='0.3.15',version:pkg.version,archiveSha256:digest(fs.readFileSync(archive)),files:checks,stage,previousArchive:backup};
  fs.writeFileSync(path.join(root,'test-results/local-0.3.15-package-source.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify({passed:report.passed,version:pkg.version,files:checks.length,archiveSha256:report.archiveSha256}));if(!report.passed)throw new Error('Source/package mismatch');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
