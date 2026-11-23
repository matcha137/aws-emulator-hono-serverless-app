import { mkdir, readFile, writeFile } from 'node:fs/promises';
const outputs = JSON.parse(await readFile('.local/cdk-outputs.json', 'utf8')).HonoTodosLocal;
if (!outputs?.LocalApiUrl?.startsWith('http://127.0.0.1:4566/')) {
  throw new Error('Expected local CDK deployment outputs');
}
await mkdir('.local', { recursive: true });
await writeFile('.local/deployment.json', JSON.stringify({
  url: outputs.LocalApiUrl,
  restApiId: outputs.RestApiId,
  functionName: outputs.FunctionName,
  tableName: outputs.TableName,
}, null, 2) + '\n');
console.log(`CDK app: ${outputs.LocalApiUrl}\nRun npm run preview or npm run test:integration`);
