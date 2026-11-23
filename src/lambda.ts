import { handle } from 'hono/aws-lambda';
import { createApp } from './app.js';
import { dynamoStore } from './store.js';

export const handler = handle(createApp(dynamoStore()));
