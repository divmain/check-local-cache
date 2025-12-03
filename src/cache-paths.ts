import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';

function run(cmd: string, args: string[]): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      const child = spawn(cmd, args, {
        env: process.env,
        stdio: ['ignore', 'pipe', 'ignore'],
      });

      let stdout = '';
      child.stdout?.on('data', (data) => {
        stdout += data.toString();
      });

      const timeout = setTimeout(() => {
        child.kill();
        resolve(null);
      }, 5000);

      child.on('close', (code) => {
        clearTimeout(timeout);
        if (code !== 0 && !stdout) {
          resolve(null);
          return;
        }
        const out = stdout.trim();
        resolve(out.length ? out : null);
      });

      child.on('error', () => {
        clearTimeout(timeout);
        resolve(null);
      });
    } catch {
      resolve(null);
    }
  });
}

export async function getNpmCachePath(): Promise<string | null> {
  const cacheRaw = await run('npm', ['config', 'get', 'cache']);
  if (!cacheRaw) {
    return null;
  }

  const cachePath = cacheRaw.trim();
  if (!existsSync(cachePath)) {
    return null;
  }

  return cachePath;
}
