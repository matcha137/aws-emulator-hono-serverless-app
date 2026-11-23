import { serve } from '@hono/node-server';
import { createApp } from './app.js';
import { dynamoStore } from './store.js';

process.env.AWS_REGION ??= 'us-east-1';
process.env.AWS_ACCESS_KEY_ID = 'local';
process.env.AWS_SECRET_ACCESS_KEY = 'local';
process.env.DYNAMODB_ENDPOINT = 'http://127.0.0.1:18000';
process.env.TABLE_NAME = 'hono-todos-local';
const app = createApp(dynamoStore());
serve({ fetch: app.fetch, hostname: '0.0.0.0', port: 3000 }, () => console.log('Hono: http://localhost:3000'));
