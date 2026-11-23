// Intentionally fixed to the emulator; deployment never targets a real AWS account.
export const endpoint = 'http://127.0.0.1:4566';
export const region = 'us-east-1';
export const config = { endpoint, region, credentials: { accessKeyId: 'test', secretAccessKey: 'test' } };
export const tableName = 'hono-todos';
export const functionName = 'hono-todos-api';
