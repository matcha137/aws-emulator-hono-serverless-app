import { DynamoDBClient, CreateTableCommand, waitUntilTableExists } from '@aws-sdk/client-dynamodb';

const client = new DynamoDBClient({ endpoint: 'https://127.0.0.1:9297', region: 'us-east-1' });
const TableName = 'hono-todos-local';
try {
  await client.send(new CreateTableCommand({
    TableName, BillingMode: 'PAY_PER_REQUEST',
    KeySchema: [{ AttributeName: 'id', KeyType: 'HASH' }],
    AttributeDefinitions: [{ AttributeName: 'id', AttributeType: 'S' }],
  }));
} catch (error) {
  if (error.name !== 'ResourceInUseException') throw error;
}
await waitUntilTableExists({ client, maxWaitTime: 30, minDelay: 1 }, { TableName });
console.log(`AWS Emulator: ${TableName} is ready`);
