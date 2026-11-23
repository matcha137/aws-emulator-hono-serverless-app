import { serve } from '@hono/node-server';
import { createApp } from './app.js';
import { dynamoStore } from './store.js';
import { readFile } from 'node:fs/promises';

process.env.AWS_REGION ??= 'us-east-1';
process.env.AWS_ACCESS_KEY_ID = 'test';
process.env.AWS_SECRET_ACCESS_KEY = 'test';
process.env.DYNAMODB_ENDPOINT = 'http://127.0.0.1:4566';
if (!process.env.TABLE_NAME) {
  try {
    const deployment = JSON.parse(await readFile('.local/deployment.json', 'utf8'));
    process.env.TABLE_NAME = deployment.tableName;
  } catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) throw error;
  }
}
const app = createApp(dynamoStore());
serve({ fetch: app.fetch, hostname: '0.0.0.0', port: 3000 }, () => console.log('Hono: http://localhost:3000'));
