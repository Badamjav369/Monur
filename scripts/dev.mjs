// Backend (http://127.0.0.1:8787) болон frontend (http://localhost:5173)-ийг нэг терминалд зэрэг асаана.
// Ctrl+C дарахад хоёулангийх нь зогсоно. Нэмэлт сан шаардахгүй.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const apps = [
  { name: 'api', dir: 'backend', color: '\x1b[35m' },
  { name: 'web', dir: 'frontend', color: '\x1b[36m' },
];

const missing = apps.filter((a) => !existsSync(`${root}${a.dir}/node_modules/.bin`));
if (missing.length) {
  console.error(`node_modules алга: ${missing.map((a) => a.dir).join(', ')}. Эхлээд "npm run setup" ажиллуулна уу.`);
  process.exit(1);
}

const children = apps.map(({ name, dir, color }) => {
  const child = spawn('npm', ['run', 'dev'], { cwd: `${root}${dir}`, shell: true, env: { ...process.env, FORCE_COLOR: '1' } });
  const tag = `${color}[${name}]\x1b[0m `;
  const pipe = (stream, out) => {
    let rest = '';
    stream.on('data', (chunk) => {
      const lines = (rest + chunk).split(/\r?\n/);
      rest = lines.pop();
      for (const line of lines) out.write(`${tag}${line}\n`);
    });
  };
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);
  child.on('exit', (code) => {
    if (!stopping) {
      console.error(`${tag}зогслоо (код ${code}). Нөгөөг нь мөн зогсооно.`);
      stop(code ?? 1);
    }
  });
  return child;
});

let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const c of children) {
    if (c.exitCode !== null || !c.pid) continue;
    // shell:true үед дэд процессуудыг хамт зогсоох
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(c.pid), '/t', '/f']);
    else c.kill('SIGTERM');
  }
  setTimeout(() => process.exit(code), 300);
}

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
