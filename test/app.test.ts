import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import type { Todo, TodoStore } from '../src/store.js';

function fixture() {
  const data = new Map<string, Todo>();
  const store: TodoStore = {
    async list() { return [...data.values()]; },
    async get(id) { return data.get(id); },
    async create(todo) { data.set(todo.id, todo); },
    async update(id, completed) { const todo = data.get(id); if (todo) todo.completed = completed; return todo; },
    async delete(id) { return data.delete(id); },
  };
  return createApp(store);
}
test('invalid payloads return 400 without creating tasks', async () => {
  const app = fixture();
  const titleError = 'title must be a non-empty string of at most 200 characters';
  for (const [body, error] of [
    ['{', 'Invalid JSON body'],
    ['null', 'Expected a JSON object'],
    ['[]', 'Expected a JSON object'],
    ['42', 'Expected a JSON object'],
    ['{}', titleError],
    ['{"title":" "}', titleError],
    [JSON.stringify({ title: 'x'.repeat(201) }), titleError],
  ]) {
    const response = await app.request('/todos', { method: 'POST', body, headers: { 'content-type': 'application/json' } });
    assert.equal(response.status, 400, body);
    assert.deepEqual(await response.json(), { error }, body);
  }
  assert.deepEqual(await (await app.request('/todos')).json(), { items: [] });
});
test('create and update preserve title and reject non-boolean completed', async () => {
  const app = fixture();
  const response = await app.request('/todos', { method: 'POST', body: JSON.stringify({ title: '  日本語タスク  ' }) });
  assert.equal(response.status, 201);
  const todo = await response.json();
  assert.equal(todo.title, '日本語タスク');
  assert.equal(todo.completed, false);
  const invalid = await app.request(`/todos/${todo.id}`, { method: 'PATCH', body: '{"completed":"true"}' });
  assert.equal(invalid.status, 400);
  assert.deepEqual(await invalid.json(), { error: 'completed must be a boolean' });
  assert.equal((await (await app.request(`/todos/${todo.id}`)).json()).completed, false);
  assert.equal((await app.request(`/todos/${todo.id}`, { method: 'DELETE' })).status, 204);
  assert.equal((await app.request(`/todos/${todo.id}`)).status, 404);
});
test('unexpected storage failures return a generic JSON error', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const app = createApp({ list: async () => { throw new Error('database unavailable'); } } as unknown as TodoStore);
  const response = await app.request('/todos');
  assert.equal(response.status, 500);
  assert.equal(log.mock.callCount(), 1);
  assert.deepEqual(await response.json(), { error: 'Internal server error' });
});

test('root, API index, health and unknown routes', async () => {
  const app = fixture();
  const root = await app.request('/');
  assert.equal(root.status, 200);
  assert.match(root.headers.get('content-type') ?? '', /^text\/html/);
  assert.deepEqual(await (await app.request('/api')).json(), {
    name: 'Hono Serverless Todo API',
    endpoints: ['GET /health', 'GET /todos', 'POST /todos', 'GET /todos/:id', 'PATCH /todos/:id', 'DELETE /todos/:id'],
  });
  assert.deepEqual(await (await app.request('/health')).json(), { status: 'ok' });
  const missing = await app.request('/unknown');
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { error: 'Not found' });
});

test('a trimmed 200-character title is valid and changes persist', async () => {
  const app = fixture();
  const title = 'x'.repeat(200);
  const response = await app.request('/todos', { method: 'POST', body: JSON.stringify({ title: ' ' + title + ' ' }) });
  assert.equal(response.status, 201);
  const todo = await response.json();
  assert.equal(todo.title, title);
  assert.deepEqual(await (await app.request('/todos')).json(), { items: [todo] });
  for (const completed of [true, false]) {
    const path = '/todos/' + todo.id;
    const updated = await app.request(path, { method: 'PATCH', body: JSON.stringify({ completed }) });
    assert.equal(updated.status, 200);
    assert.deepEqual(await updated.json(), { ...todo, completed });
    assert.deepEqual(await (await app.request(path)).json(), { ...todo, completed });
  }
});

test('missing todos return the same error for reads, updates and deletes', async () => {
  const app = fixture();
  for (const method of ['GET', 'PATCH', 'DELETE']) {
    const body = method === 'PATCH' ? '{"completed":false}' : undefined;
    const response = await app.request('/todos/missing', { method, body });
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { error: 'Todo not found' });
  }
});
