import { serve } from '@hono/node-server';
import { createApp } from './app.js';
import { dynamoStore } from './store.js';

if (!process.env.DYNAMODB_ENDPOINT || !process.env.TABLE_NAME) {
  throw new Error('Run npm run dev to load the AWS Emulator configuration');
}
const app = createApp(dynamoStore());
serve({ fetch: app.fetch, hostname: '127.0.0.1', port: 3000 }, () => console.log('Hono: http://127.0.0.1:3000'));
