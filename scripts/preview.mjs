import { createServer, request } from 'node:http';
import { readFile } from 'node:fs/promises';

const { url } = JSON.parse(await readFile('.local/deployment.json', 'utf8'));
if (!url.startsWith('http://127.0.0.1:4566/')) throw new Error('Expected local emulator URL');
// Forward every request through API Gateway → Lambda, including the UI.
createServer((incoming, outgoing) => {
  const upstream = request(url + (incoming.url ?? '/'), {
    method: incoming.method,
    headers: { ...incoming.headers, host: '127.0.0.1:4566' },
  }, (response) => {
    outgoing.writeHead(response.statusCode ?? 502, response.headers);
    response.pipe(outgoing);
  });
  upstream.on('error', () => {
    if (!outgoing.headersSent) outgoing.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' });
    outgoing.end('LocalStack に接続できません。npm run local:up と npm run deploy:local を実行してください。');
  });
  incoming.on('aborted', () => upstream.destroy());
  incoming.pipe(upstream);
}).listen(3000, '0.0.0.0', () => console.log('Serverless app preview: http://localhost:3000'));
