import { DynamoDBClient, CreateTableCommand, waitUntilTableExists } from '@aws-sdk/client-dynamodb';

const client = new DynamoDBClient({
  endpoint: 'http://127.0.0.1:18000', region: 'us-east-1',
  credentials: { accessKeyId: 'local', secretAccessKey: 'local' },
});
let ready = false;
for (let attempt = 0; attempt < 30; attempt++) {
  try {
    await client.send(new CreateTableCommand({
      TableName: 'hono-todos-local', BillingMode: 'PAY_PER_REQUEST',
      KeySchema: [{ AttributeName: 'id', KeyType: 'HASH' }],
      AttributeDefinitions: [{ AttributeName: 'id', AttributeType: 'S' }],
    }));
    ready = true; break;
  } catch (error) {
    if (error.name === 'ResourceInUseException') { ready = true; break; }
    if (error.code !== 'ECONNREFUSED' && error.code !== 'ECONNRESET') throw error;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}
if (!ready) throw new Error('DynamoDB Local did not become ready');
await waitUntilTableExists({ client, maxWaitTime: 30, minDelay: 1 }, { TableName: 'hono-todos-local' });
console.log('DynamoDB Local: hono-todos-local is ready');
