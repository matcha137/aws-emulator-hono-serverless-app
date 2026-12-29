// Explicit-state refinement check. Each edge starts from a fresh copy of the
// specification state. Explore each reachable state once, in breadth-first order.
import assert from 'node:assert/strict';
import { mock } from 'node:test';
import { DynamoDBDocumentClient, PutCommand, UpdateCommand, DeleteCommand, GetCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { createApp } from '../src/app.ts';
import { dynamoStore } from '../src/store.ts';

const ids = ['a', 'b'];
const times = [0, 1000];
const titles = ['題', 'x'.repeat(200)];
const actions = [{ op: 'list' }];
for (const id of ids) {
  for (const title of titles) {
    for (const time of times) actions.push({ op: 'create', id, title, time });
  }
  actions.push({ op: 'get', id }, { op: 'delete', id });
  for (const completed of [true, false]) actions.push({ op: 'update', id, completed });
  for (const body of ['{', 'null', '[]', '{}', '{"completed":0}', '{"completed":"true"}']) {
    actions.push({ op: 'invalid', method: 'PATCH', id, body });
  }
}
for (const body of ['{', 'null', '[]', '{}', '{"title":42}', '{"title":"  "}', JSON.stringify({ title: 'x'.repeat(201) })]) {
  actions.push({ op: 'invalid', method: 'POST', body });
}

// Abstract state is a partial map from ID to immutable task records.
function step(state, action) {
  const { op, id, title, time, completed } = action;
  const next = { ...state };
  const current = state[id];
  switch (op) {
    case 'invalid': return { next, status: 400 };
    case 'list': return { next, status: 200 };
    case 'create':
      if (current) return { next, status: 500, body: { error: 'Internal server error' } };
      next[id] = { id, title, completed: false, createdAt: new Date(time).toISOString() };
      return { next, status: 201, body: next[id] };
  }
  if (!current) return { next, status: 404, body: { error: 'Todo not found' } };
  if (op === 'delete') {
    delete next[id];
    return { next, status: 204, body: null };
  }
  if (op === 'update') next[id] = { ...current, completed };
  return { next, status: 200, body: next[id] };
}

function request(app, action) {
  const { op, id, title, completed } = action;
  const path = '/todos/' + id;
  switch (op) {
    case 'list': return app.request('/todos');
    case 'get': return app.request(path);
    case 'delete': return app.request(path, { method: 'DELETE' });
    case 'create': return app.request('/todos', { method: 'POST', body: JSON.stringify({ title: ' ' + title + ' ' }) });
    case 'update': return app.request(path, { method: 'PATCH', body: JSON.stringify({ completed }) });
    case 'invalid': return app.request(id ? path : '/todos', { method: action.method, body: action.body });
  }
}

// Atomic DynamoDB subset. Reject unsupported commands even if Hono catches
// the exception and maps it to a status expected for a UUID collision.
function execute(rows, command) {
  const input = command.input;
  const id = input.Key?.id ?? input.Item?.id;
  const old = rows[id];
  const conflict = Object.assign(new Error('condition failed'), { name: 'ConditionalCheckFailedException' });
  if (command instanceof ScanCommand) return { Items: Object.values(rows) };
  if (command instanceof GetCommand) return { Item: old };
  if (command instanceof PutCommand) {
    assert.equal(input.ConditionExpression, 'attribute_not_exists(id)');
    if (old) throw conflict;
    rows[id] = input.Item;
    return {};
  }
  if (command instanceof UpdateCommand) {
    assert.equal(input.ConditionExpression, 'attribute_exists(id)');
    assert.equal(input.UpdateExpression, 'SET completed = :completed');
    assert.equal(input.ReturnValues, 'ALL_NEW');
    if (!old) throw conflict;
    rows[id] = { ...old, completed: input.ExpressionAttributeValues[':completed'] };
    return { Attributes: rows[id] };
  }
  assert.ok(command instanceof DeleteCommand);
  assert.equal(input.ReturnValues, 'ALL_OLD');
  delete rows[id];
  return { Attributes: old };
}

function key(state) {
  return JSON.stringify(ids.map(id => state[id]));
}

async function verify() {
  let rows, action, unexpected, calls;
  mock.timers.enable({ apis: ['Date'], now: 0 });
  mock.method(crypto, 'randomUUID', () => action.id);
  mock.method(console, 'error', error => {
    if (error.name !== 'ConditionalCheckFailedException') unexpected = error;
  });
  mock.method(DynamoDBDocumentClient.prototype, 'send', async command => {
    calls++;
    try {
      assert.equal(calls, 1);
      assert.equal(command.input.TableName, process.env.TABLE_NAME ?? 'hono-todos');
      return structuredClone(execute(rows, command));
    } catch (error) {
      if (error.name !== 'ConditionalCheckFailedException') unexpected = error;
      throw error;
    }
  });
  const app = createApp(dynamoStore());
  const queue = [{ state: {}, trace: [] }];
  const seen = new Set([key({})]);
  let edges = 0;
  for (const { state, trace } of queue) {
    for (action of actions) {
      const path = [...trace, action];
      try {
        const expected = step(state, action);
        rows = structuredClone(state);
        calls = 0;
        mock.timers.setTime(action.time ?? 2000);
        const response = await request(app, action);
        if (unexpected) throw unexpected;
        assert.equal(calls, action.op === 'invalid' ? 0 : 1);
        assert.equal(response.status, expected.status);
        assert.deepEqual(rows, expected.next);
        const body = response.status === 204 ? response.body : await response.json();
        if (action.op === 'list') {
          // Equal timestamps permit either order.
          assert.deepEqual(body.items.map(item => item.createdAt), Object.values(state).map(item => item.createdAt).sort().reverse());
          assert.deepEqual(body.items.sort(byId), Object.values(state).sort(byId));
        } else if (action.op === 'invalid') {
          assert.ok(typeof body.error === 'string' && body.error.length > 0);
        } else {
          assert.deepEqual(body, expected.body);
        }
        edges++;
        const target = key(expected.next);
        if (!seen.has(target)) {
          seen.add(target);
          queue.push({ state: expected.next, trace: path });
        }
      } catch (error) {
        throw new Error('Counterexample: ' + JSON.stringify(path), { cause: error });
      }
    }
  }
  const domain = (1 + titles.length * times.length * 2) ** ids.length;
  assert.equal(seen.size, domain);
  assert.equal(edges, domain * actions.length);
  console.log('Verified %d reachable states × %d actions = %d transitions', seen.size, actions.length, edges);
}

function byId(a, b) { return a.id.localeCompare(b.id); }

try {
  await verify();
} finally {
  mock.reset();
}
