import { build } from 'esbuild';
import { mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const emulator = process.argv.includes('--emulator');
const outputDir = emulator ? '.local/emulator-build' : 'dist';
const bundle = `${outputDir}/index.cjs`;
await mkdir(outputDir, { recursive: true });
await build({
  entryPoints: ['src/lambda.ts'],
  outfile: bundle,
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  sourcemap: true,
  // The Emulator supplies its own DynamoDB SDK inside the Lambda runtime.
  ...(emulator ? { external: ['@aws-sdk/client-dynamodb', '@aws-sdk/lib-dynamodb'] } : {}),
});
execFileSync('zip', ['-j', '-q', `${outputDir}/function.zip`, bundle, `${bundle}.map`]);
console.log(`Built ${outputDir}/function.zip`);
