// Read-only final source/package/embedded-integrity verification.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const asar=require('@electron/asar');
const {NtExecutable,NtExecutableResource}=require('resedit');
const root=path.resolve(__dirname,'../..');
const candidate=path.join(root,'release/build-0.3.15-local-development-checks-final-20261020/win-unpacked');
const resources=path.join(candidate,'resources'),archive=path.join(resources,'app.asar');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]);}
async function main(){
 const sourceFiles=[...files(path.join(root,'src')),...files(path.join(root,'tests')),path.join(root,'package.json'),path.join(root,'package-lock.json')];
 const snapshot={version:'0.3.15',capturedAt:new Date().toISOString(),files:Object.fromEntries(sourceFiles.map(f=>[path.relative(root,f).replace(/\\/g,'/'),hash(fs.readFileSync(f))]))};
 const snapshotFile=path.join(__dirname,'source-final-snapshot.json');
 if(process.argv.includes('--freeze')){if(fs.existsSync(snapshotFile))throw Error('Final source already frozen');fs.writeFileSync(snapshotFile,JSON.stringify(snapshot,null,2));console.log('Frozen final source: '+sourceFiles.length+' files');return;}
 const frozen=JSON.parse(fs.readFileSync(snapshotFile,'utf8'));
 const sourceUnchanged=JSON.stringify(snapshot.files)===JSON.stringify(frozen.files);
 const checks=files(path.join(root,'dist')).map(file=>{const nativeName=path.relative(root,file);const name=nativeName.replace(/\\/g,'/');return {file:name,matched:hash(fs.readFileSync(file))===hash(asar.extractFile(archive,nativeName))};});
 const version=JSON.parse(asar.extractFile(archive,'package.json').toString()).version;
 const manifest=JSON.parse(fs.readFileSync(path.join(resources,'studio-version.json'),'utf8'));
 const integrity=await require('app-builder-lib/out/asar/integrity').computeData({resourcesPath:resources,resourcesRelativePath:'resources',resourcesDestinationPath:resources,extraResourceMatchers:null});
 const executable=NtExecutable.from(fs.readFileSync(path.join(candidate,'TingYun Studio.exe')));
 const embedded=NtExecutableResource.from(executable).entries.filter(e=>e.type==='INTEGRITY'&&e.id==='ELECTRONASAR');
 const expected=Object.entries(integrity).map(([file,v])=>({file:path.win32.normalize(file),alg:v.algorithm,value:v.hash}));
 const recorded=embedded.length===1?JSON.parse(Buffer.from(embedded[0].bin).toString()):null;
 const sort=v=>JSON.stringify(v?.slice().sort((a,b)=>a.file.localeCompare(b.file)));
 const integrityMatched=sort(expected)===sort(recorded);
 const report={passed:sourceUnchanged&&checks.every(c=>c.matched)&&version==='0.3.15'&&manifest.version===version&&integrityMatched,version,sourceUnchanged,archiveSha256:hash(fs.readFileSync(archive)),executableSha256:hash(fs.readFileSync(path.join(candidate,'TingYun Studio.exe'))),integrityMatched,embedded:recorded,files:checks};
 fs.writeFileSync(path.join(root,'test-results/local-0.3.15-package-source.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify({...report,files:checks.length}));if(!report.passed)throw Error('Package identity verification failed');
}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
