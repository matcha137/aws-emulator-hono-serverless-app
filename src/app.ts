import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { TodoStore } from './store.js';
import { page } from './ui.js';

async function objectBody(request: { json(): Promise<unknown> }): Promise<Record<string, unknown>> {
  let value: unknown;
  try { value = await request.json(); }
  catch { throw new HTTPException(400, { message: 'Invalid JSON body' }); }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new HTTPException(400, { message: 'Expected a JSON object' });
  }
  return value as Record<string, unknown>;
}

export function createApp(store: TodoStore) {
  const app = new Hono();
  app.get('/', (c) => c.html(page));
  app.get('/api', (c) => c.json({ name: 'Hono Serverless Todo API', endpoints: ['GET /health', 'GET /todos', 'POST /todos', 'GET /todos/:id', 'PATCH /todos/:id', 'DELETE /todos/:id'] }));
  app.get('/health', (c) => c.json({ status: 'ok' }));
  app.get('/todos', async (c) => c.json({ items: await store.list() }));
  app.post('/todos', async (c) => {
    const body = await objectBody(c.req);
    if (typeof body.title !== 'string' || !body.title.trim() || body.title.trim().length > 200) {
      return c.json({ error: 'title must be a non-empty string of at most 200 characters' }, 400);
    }
    const todo = { id: crypto.randomUUID(), title: body.title.trim(), completed: false, createdAt: new Date().toISOString() };
    await store.create(todo);
    return c.json(todo, 201);
  });
  app.get('/todos/:id', async (c) => {
    const todo = await store.get(c.req.param('id'));
    return todo ? c.json(todo) : c.json({ error: 'Todo not found' }, 404);
  });
  app.patch('/todos/:id', async (c) => {
    const body = await objectBody(c.req);
    if (typeof body.completed !== 'boolean') return c.json({ error: 'completed must be a boolean' }, 400);
    const todo = await store.update(c.req.param('id'), body.completed);
    return todo ? c.json(todo) : c.json({ error: 'Todo not found' }, 404);
  });
  app.delete('/todos/:id', async (c) => {
    return await store.delete(c.req.param('id')) ? c.body(null, 204) : c.json({ error: 'Todo not found' }, 404);
  });
  app.notFound((c) => c.json({ error: 'Not found' }, 404));
  app.onError((error, c) => {
    if (error instanceof HTTPException) return c.json({ error: error.message }, error.status);
    console.error(error);
    return c.json({ error: 'Internal server error' }, 500);
  });
  return app;
}
