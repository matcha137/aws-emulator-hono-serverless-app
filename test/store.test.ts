import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { DynamoDBDocumentClient, ScanCommand, PutCommand, GetCommand, UpdateCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { dynamoStore } from '../src/store.js';

const todo = { id: 'one', title: 'test', completed: false, createdAt: '2026-01-01T00:00:00Z' };
const TableName = 'test-todos';
const Key = { id: todo.id };

function fixture(t: TestContext, ...responses: unknown[]) {
  const commands: unknown[] = [];
  t.mock.method(DynamoDBDocumentClient.prototype, 'send', async (command: unknown) => {
    commands.push(command);
    assert.ok(responses.length, 'unexpected DynamoDB request');
    const result = responses.shift();
    if (result instanceof Error) throw result;
    return result;
  });
  const env = process.env;
  process.env = { ...env, TABLE_NAME: TableName };
  t.after(() => { process.env = env; });
  return { store: dynamoStore(), commands };
}

test('scan omits the initial key, follows pagination and sorts newest first', async (t) => {
  const newer = { ...todo, id: 'two', createdAt: '2026-02-01T00:00:00Z' };
  const { store, commands } = fixture(t, { Items: [todo], LastEvaluatedKey: Key }, { Items: [newer] }, {});
  assert.deepEqual(await store.list(), [newer, todo]);
  assert.deepEqual(await store.list(), []);
  const inputs = commands.map(command => {
    assert.ok(command instanceof ScanCommand);
    return command.input;
  });
  assert.deepEqual(inputs, [{ TableName }, { TableName, ExclusiveStartKey: Key }, { TableName }]);
});

test('create prevents overwrites and get reads consistently', async (t) => {
  const { store, commands } = fixture(t, {}, { Item: todo }, {});
  await store.create(todo);
  assert.deepEqual(await store.get(todo.id), todo);
  assert.equal(await store.get('missing'), undefined);
  const [put, get] = commands;
  assert.ok(put instanceof PutCommand);
  assert.deepEqual(put.input, { TableName, Item: todo, ConditionExpression: 'attribute_not_exists(id)' });
  assert.ok(get instanceof GetCommand);
  assert.deepEqual(get.input, { TableName, Key, ConsistentRead: true });
});

test('update returns the changed item and only treats conditional failures as missing', async (t) => {
  const updated = { ...todo, completed: true };
  const missing = Object.assign(new Error(), { name: 'ConditionalCheckFailedException' });
  const failure = new Error('unavailable');
  const { store, commands } = fixture(t, { Attributes: updated }, missing, failure);
  assert.deepEqual(await store.update(todo.id, true), updated);
  const [update] = commands;
  assert.ok(update instanceof UpdateCommand);
  assert.deepEqual(update.input, {
    TableName, Key, UpdateExpression: 'SET completed = :completed',
    ExpressionAttributeValues: { ':completed': true },
    ConditionExpression: 'attribute_exists(id)', ReturnValues: 'ALL_NEW',
  });
  assert.equal(await store.update('missing', false), undefined);
  await assert.rejects(store.update(todo.id, false), failure);
});

test('delete reports whether an item existed', async (t) => {
  const { store, commands } = fixture(t, { Attributes: todo }, {});
  assert.equal(await store.delete(todo.id), true);
  assert.equal(await store.delete(todo.id), false);
  const [del] = commands;
  assert.ok(del instanceof DeleteCommand);
  assert.deepEqual(del.input, { TableName, Key, ReturnValues: 'ALL_OLD' });
});

test('DynamoDB uses default settings and respects region, endpoint and table overrides', async (t) => {
  const env = process.env;
  process.env = { ...env };
  t.after(() => { process.env = env; });
  delete process.env.AWS_REGION;
  delete process.env.DYNAMODB_ENDPOINT;
  delete process.env.TABLE_NAME;
  const clients: DynamoDBDocumentClient[] = [];
  t.mock.method(DynamoDBDocumentClient.prototype, 'send', async function (this: DynamoDBDocumentClient, command: GetCommand) {
    clients.push(this);
    assert.equal(command.input.TableName, clients.length === 1 ? 'hono-todos' : TableName);
    return {};
  });
  await dynamoStore().get(todo.id);
  assert.equal(await clients[0].config.region(), 'us-east-1');

  process.env.AWS_REGION = 'ap-northeast-1';
  process.env.DYNAMODB_ENDPOINT = 'http://localhost:8042';
  process.env.TABLE_NAME = TableName;
  await dynamoStore().get(todo.id);
  assert.equal(await clients[1].config.region(), 'ap-northeast-1');
  const endpoint = await clients[1].config.endpoint?.();
  assert.ok(endpoint);
  assert.equal(endpoint.hostname, 'localhost');
  assert.equal(endpoint.port, 8042);
});

test('a non-Error rejection with a matching name is propagated', async (t) => {
  const failure = { name: 'ConditionalCheckFailedException' };
  t.mock.method(DynamoDBDocumentClient.prototype, 'send', async () => { throw failure; });
  await assert.rejects(dynamoStore().update(todo.id, false), (error) => error === failure);
});
