const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const data = path.join(process.env.APPDATA, 'TingYun Studio');
const taskId = 'ac01ddc6-d45a-489c-a3e1-5328305a1744';
async function main() {
  const port = fs.readFileSync(path.join(data,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0];
  if (!/^\d+$/.test(port)) throw new Error('No local diagnostic connection');
  const browser = await chromium.connectOverCDP('http://127.0.0.1:' + port);
  try {
    const page = browser.contexts().flatMap(c => c.pages()).find(p => p.url().startsWith('file:') && p.url().includes('/renderer/index.html'));
    if (!page) throw new Error('Actual Studio renderer not found');
    await page.waitForFunction(() => Boolean(window.studio?.bootstrap));
    const task = (await page.evaluate(() => window.studio.bootstrap())).tasks.find(t => t.id === taskId);
    if (task.status !== 'failed' || task.workspaceMode !== 'isolated' || !task.workspace?.branch.startsWith('codex/explore-recovery-')) throw new Error('Task state changed before retry');
    const next = await page.evaluate(id => window.studio.taskAction(id,'retry'), taskId);
    const report = { taskId, status: next.status, stage: next.stage, directory: next.snapshot.project.directory, resumedAt: new Date().toISOString(), actualPackagedClient: true };
    fs.writeFileSync(path.join(__dirname,'resume.json'),JSON.stringify(report,null,2));
    console.log(JSON.stringify(report));
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e.message); process.exitCode = 1; });
