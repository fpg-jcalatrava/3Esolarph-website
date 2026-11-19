import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';

// Each running server needs its own output directory. Next may choose another
// port when 3000 is busy, but otherwise both servers would share build files.
const distDir = `.next-dev-${process.pid}`;
const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, NEXT_DEV_DIST_DIR: distDir },
});
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => child.kill(signal));
}
child.on('error', (error) => { console.error(error); process.exitCode = 1; });
child.on('exit', (code, signal) => {
  rmSync(distDir, { recursive: true, force: true });
  process.exitCode = code ?? (signal ? 1 : 0);
});
