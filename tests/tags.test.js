process.env.NODE_ENV = 'test';

const request = require('supertest');
const app = require('../src/index');
const { db } = require('../src/db/connection');
const { createSchema } = require('../src/db/schema');

let taskId;

beforeAll(() => {
  createSchema(db);
});

beforeEach(() => {
  db.exec('DELETE FROM task_tags; DELETE FROM comments; DELETE FROM tasks; DELETE FROM projects; DELETE FROM users; DELETE FROM tags;');
  taskId = db.prepare("INSERT INTO tasks (title) VALUES ('Taggable task')").run().lastInsertRowid;
});

async function createTag(name) {
  const res = await request(app).post('/tags').send({ name });
  return res.body;
}

describe('GET /tags', () => {
  test('returns an empty array when there are no tags', async () => {
    const res = await request(app).get('/tags');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('returns all tags in alphabetical order', async () => {
    await createTag('urgent');
    await createTag('bug');
    const res = await request(app).get('/tags');
    expect(res.status).toBe(200);
    expect(res.body.map((t) => t.name)).toEqual(['bug', 'urgent']);
  });
});

describe('POST /tags', () => {
  test('creates a tag', async () => {
    const res = await request(app).post('/tags').send({ name: 'backend' });
    expect(res.status).toBe(201);
    expect(res.body.id).toBeDefined();
    expect(res.body.name).toBe('backend');
  });

  test('stores the tag name lowercased and trimmed', async () => {
    const res = await request(app).post('/tags').send({ name: '  FrontEnd ' });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('frontend');
  });

  test('returns 400 when the name is missing', async () => {
    const res = await request(app).post('/tags').send({});
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'name is required' });
  });

  test('returns 400 when the name is blank', async () => {
    const res = await request(app).post('/tags').send({ name: '   ' });
    expect(res.status).toBe(400);
  });

  test('returns 409 when the tag already exists', async () => {
    await createTag('bug');
    const res = await request(app).post('/tags').send({ name: 'Bug' });
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'tag already exists' });
  });
});

describe('POST /tasks/:id/tags', () => {
  test('applies a tag to a task', async () => {
    const tag = await createTag('bug');
    const res = await request(app).post(`/tasks/${taskId}/tags`).send({ tag_id: tag.id });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ task_id: taskId, tag_id: tag.id });

    const task = await request(app).get(`/tasks/${taskId}`);
    expect(task.body.tags.map((t) => t.name)).toEqual(['bug']);
  });

  test('returns 404 when the task does not exist', async () => {
    const tag = await createTag('bug');
    const res = await request(app).post('/tasks/99999/tags').send({ tag_id: tag.id });
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Task not found' });
  });

  test('returns 400 when tag_id is missing', async () => {
    const res = await request(app).post(`/tasks/${taskId}/tags`).send({});
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'tag_id is required' });
  });

  test('returns 404 when the tag does not exist', async () => {
    const res = await request(app).post(`/tasks/${taskId}/tags`).send({ tag_id: 99999 });
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Tag not found' });
  });

  test('returns 409 when the tag is already applied to the task', async () => {
    const tag = await createTag('bug');
    await request(app).post(`/tasks/${taskId}/tags`).send({ tag_id: tag.id });
    const res = await request(app).post(`/tasks/${taskId}/tags`).send({ tag_id: tag.id });
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'tag already applied to this task' });
  });
});

describe('DELETE /tasks/:id/tags/:tagId', () => {
  test('removes a tag from a task', async () => {
    const tag = await createTag('bug');
    await request(app).post(`/tasks/${taskId}/tags`).send({ tag_id: tag.id });

    const res = await request(app).delete(`/tasks/${taskId}/tags/${tag.id}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ deleted: true });

    const task = await request(app).get(`/tasks/${taskId}`);
    expect(task.body.tags).toEqual([]);
  });

  test('returns 404 when the tag is not applied to the task', async () => {
    const tag = await createTag('bug');
    const res = await request(app).delete(`/tasks/${taskId}/tags/${tag.id}`);
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Tag not applied to this task' });
  });

  test('returns 404 when the task does not exist', async () => {
    const tag = await createTag('bug');
    const res = await request(app).delete(`/tasks/99999/tags/${tag.id}`);
    expect(res.status).toBe(404);
  });
});
