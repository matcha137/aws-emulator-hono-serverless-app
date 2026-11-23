import { Agent } from 'node:https';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand, ScanCommand, UpdateCommand, DeleteCommand, type ScanCommandInput } from '@aws-sdk/lib-dynamodb';

export type Todo = { id: string; title: string; completed: boolean; createdAt: string };
export interface TodoStore {
  list(): Promise<Todo[]>;
  get(id: string): Promise<Todo | undefined>;
  create(todo: Todo): Promise<void>;
  update(id: string, completed: boolean): Promise<Todo | undefined>;
  delete(id: string): Promise<boolean>;
}

export function dynamoStore(): TodoStore {
  const endpoint = process.env.DYNAMODB_ENDPOINT;
  const tlsServerName = process.env.DYNAMODB_TLS_SERVER_NAME;
  const client = DynamoDBDocumentClient.from(new DynamoDBClient({
    region: process.env.AWS_REGION ?? 'us-east-1',
    ...(endpoint ? { endpoint } : {}),
    // Docker resolves the Compose service name, while the emulator's certificate names localhost.
    ...(endpoint && tlsServerName ? { requestHandler: { httpsAgent: new Agent({ servername: tlsServerName }) } } : {}),
  }));
  const TableName = process.env.TABLE_NAME ?? 'hono-todos';
  return {
    async list() {
      const items: Todo[] = [];
      let ExclusiveStartKey: ScanCommandInput['ExclusiveStartKey'];
      do {
        const page = await client.send(new ScanCommand({ TableName, ExclusiveStartKey }));
        items.push(...(page.Items ?? []) as Todo[]);
        ExclusiveStartKey = page.LastEvaluatedKey;
      } while (ExclusiveStartKey);
      return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async get(id) {
      const result = await client.send(new GetCommand({ TableName, Key: { id }, ConsistentRead: true }));
      return result.Item as Todo | undefined;
    },
    async create(todo) {
      await client.send(new PutCommand({ TableName, Item: todo, ConditionExpression: 'attribute_not_exists(id)' }));
    },
    async update(id, completed) {
      try {
        const result = await client.send(new UpdateCommand({
          TableName, Key: { id }, UpdateExpression: 'SET completed = :completed',
          ExpressionAttributeValues: { ':completed': completed },
          ConditionExpression: 'attribute_exists(id)', ReturnValues: 'ALL_NEW',
        }));
        return result.Attributes as Todo;
      } catch (error) {
        if (error instanceof Error && error.name === 'ConditionalCheckFailedException') return undefined;
        throw error;
      }
    },
    async delete(id) {
      const result = await client.send(new DeleteCommand({ TableName, Key: { id }, ReturnValues: 'ALL_OLD' }));
      return !!result.Attributes;
    },
  };
}
