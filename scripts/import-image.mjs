// Optional workaround for Docker's vfs driver on small disks.
// crane export merges layers before Docker stores them, avoiding per-layer copies.
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';

const [source, target = source] = process.argv.slice(2);
if (!source) throw new Error('Usage: node scripts/import-image.mjs SOURCE [TARGET]');
const crane = process.env.CRANE ?? '.local/bin/crane';
const { config } = JSON.parse(execFileSync(crane, ['config', source], { encoding: 'utf8' }));
const changes = [];
for (const item of config.Env ?? []) {
  const split = item.indexOf('=');
  changes.push('--change', `ENV ${item.slice(0, split)}=${JSON.stringify(item.slice(split + 1))}`);
}
for (const [key, instruction] of [['Entrypoint', 'ENTRYPOINT'], ['Cmd', 'CMD']]) {
  if (config[key]?.length) changes.push('--change', `${instruction} ${JSON.stringify(config[key])}`);
}
if (config.WorkingDir) changes.push('--change', `WORKDIR ${config.WorkingDir}`);
if (config.User) changes.push('--change', `USER ${config.User}`);
const exportProcess = spawn(crane, ['export', source, '-'], { stdio: ['ignore', 'pipe', 'inherit'] });
const importProcess = spawn('bash', ['scripts/docker.sh', 'import', ...changes, '-', target], { stdio: ['pipe', 'inherit', 'inherit'] });
exportProcess.stdout.pipe(importProcess.stdin);
const results = await Promise.all([once(exportProcess, 'exit'), once(importProcess, 'exit')]);
if (results.some(([code]) => code !== 0)) throw new Error(`Image import failed: ${JSON.stringify(results)}`);
console.log(`Imported ${target} as a single layer`);
