import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { url } = JSON.parse(await readFile('.local/deployment.json', 'utf8'));
if (!url.startsWith('http://127.0.0.1:4566/')) throw new Error('Expected local emulator URL');
async function request(path, method = 'GET', body) {
  return fetch(url + path, { method, headers: { 'content-type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
}
assert.equal((await request('/health')).status, 200);
assert.equal((await request('/todos', 'POST', { title: '' })).status, 400);
const response = await request('/todos', 'POST', { title: 'LocalStack で Hono を動かす' });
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
console.log('PASS: API Gateway → Lambda (Hono) → DynamoDB: health, validation, create, list, get, update, delete, 404');
