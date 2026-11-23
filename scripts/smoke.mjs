import assert from 'node:assert/strict';
import { url } from './test-config.mjs';
async function request(path, method = 'GET', body) {
  return fetch(url + path, { method, headers: { 'content-type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
}
assert.equal((await request('/health')).status, 200);
assert.equal((await request('/todos', 'POST', { title: '' })).status, 400);
const response = await request('/todos', 'POST', { title: 'AWS SAM CLI と DynamoDB Local で Hono を動かす' });
assert.equal(response.status, 201);
const todo = await response.json();
try {
  assert.equal(todo.completed, false);
  assert.equal((await (await request(`/todos/${todo.id}`)).json()).title, todo.title);
  assert.ok((await (await request('/todos')).json()).items.some((item) => item.id === todo.id));
  const updated = await request(`/todos/${todo.id}`, 'PATCH', { completed: true });
  assert.equal(updated.status, 200);
  assert.equal((await updated.json()).completed, true);
} finally {
  assert.equal((await request(`/todos/${todo.id}`, 'DELETE')).status, 204);
}
assert.equal((await request(`/todos/${todo.id}`)).status, 404);
assert.equal((await request(`/todos/${todo.id}`, 'PATCH', { completed: true })).status, 404);
assert.equal((await request(`/todos/${todo.id}`, 'DELETE')).status, 404);
console.log('PASS: local HTTP → Hono → DynamoDB Local: health, validation, create, list, get, update, delete, 404');
