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
  for (const body of ['{', 'null', '[]', '{}', '{"title":" "}', JSON.stringify({ title: 'x'.repeat(201) })]) {
    const response = await app.request('/todos', { method: 'POST', body, headers: { 'content-type': 'application/json' } });
    assert.equal(response.status, 400, body);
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
  assert.equal((await (await app.request(`/todos/${todo.id}`)).json()).completed, false);
  assert.equal((await app.request(`/todos/${todo.id}`, { method: 'DELETE' })).status, 204);
  assert.equal((await app.request(`/todos/${todo.id}`)).status, 404);
});
test('unexpected storage failures return a generic JSON error', async () => {
  const app = createApp({ list: async () => { throw new Error('database unavailable'); } } as unknown as TodoStore);
  const response = await app.request('/todos');
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { error: 'Internal server error' });
});
