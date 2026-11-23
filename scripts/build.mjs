import { build } from 'esbuild';
import { mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

await mkdir('dist', { recursive: true });
await build({
  entryPoints: ['src/lambda.ts'],
  outfile: 'dist/index.cjs',
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  sourcemap: true,
});
execFileSync('zip', ['-j', '-q', 'dist/function.zip', 'dist/index.cjs', 'dist/index.cjs.map']);
console.log('Built dist/function.zip');
