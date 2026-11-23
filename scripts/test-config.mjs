import { readFileSync } from 'node:fs';

export const url = readFileSync(new URL('../.local/emulator-runtime/api-url', import.meta.url), 'utf8').trim();
if (!/^https:\/\/127\.0\.0\.1:9297\/_aws\/execute-api\/[a-z0-9]+\/local$/.test(url)) {
  throw new Error('Run npm run local:up to get the local API Gateway URL.');
}
