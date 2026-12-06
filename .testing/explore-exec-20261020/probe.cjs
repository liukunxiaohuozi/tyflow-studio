const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = __dirname;
const binary = 'C:\\Users\\tingyun\\AppData\\Local\\OpenAI\\Codex\\bin\\896a0166b774037a\\codex.exe';
async function probe(name, args, cwd, timeout = 25000) {
  const env = { ...process.env };
  delete env.CODEX_WINDOWS_SANDBOX_PACKAGE_FAMILY;
  const started = Date.now();
  console.log(JSON.stringify({ name, event: 'start' }));
  return new Promise(resolve => {
    let stdout = '', stderr = '', timedOut = false;
    const child = spawn(binary, args, { cwd, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    const timer = setTimeout(() => {
      timedOut = true;
      spawn('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
    }, timeout);
    child.stdout.on('data', b => stdout += b.toString());
    child.stderr.on('data', b => stderr += b.toString());
    const finish = code => {
      clearTimeout(timer);
      const result = { name, args, cwd, code, timedOut, durationMs: Date.now() - started, stdout, stderr };
      fs.writeFileSync(path.join(root, name + '.json'), JSON.stringify(result, null, 2));
      console.log(JSON.stringify(result));
      resolve(result);
    };
    child.on('error', e => { stderr += e.message; });
    child.on('close', finish);
  });
}
const mode = process.argv[2] || 'sandbox';
const directory = process.argv[3] || 'C:\\Users\\tingyun\\Desktop\\project\\explore';
if (require.main === module && ['sandbox', 'readonly', 'small', 'prepare'].includes(mode)) {
  const cwd = mode === 'small' ? path.join(root, 'fixture') : directory;
  const filesystem = mode === 'readonly' ? '{":root"="read"}' : '{":root"="read", ":workspace_roots"="write"}';
  probe('sandbox-offline-' + mode, ['sandbox', '-c', 'windows.sandbox="elevated"', '-c', 'permissions.studio_probe.filesystem=' + filesystem, '-c', 'permissions.studio_probe.network.enabled=false', '-P', 'studio_probe', '-C', cwd, 'C:\\Windows\\System32\\cmd.exe', '/d', '/c', 'cd'], cwd, mode === 'prepare' ? 120000 : 25000);
}
module.exports = { probe };
