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
  db.prepare('INSERT INTO users (id, name, email) VALUES (1, ?, ?)').run('Commenter', 'commenter@test.com');
  taskId = db.prepare("INSERT INTO tasks (title) VALUES ('Discussed task')").run().lastInsertRowid;
});

describe('GET /tasks/:id/comments', () => {
  test('returns an empty array when the task has no comments', async () => {
    const res = await request(app).get(`/tasks/${taskId}/comments`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('returns the comments on a task with the author name', async () => {
    await request(app).post(`/tasks/${taskId}/comments`).send({ user_id: 1, body: 'First' });
    await request(app).post(`/tasks/${taskId}/comments`).send({ user_id: 1, body: 'Second' });
    const res = await request(app).get(`/tasks/${taskId}/comments`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body.map((c) => c.body).sort()).toEqual(['First', 'Second']);
    expect(res.body[0].user_name).toBe('Commenter');
    expect(res.body[0].task_id).toBe(taskId);
  });

  test('does not return comments from other tasks', async () => {
    const other = db.prepare("INSERT INTO tasks (title) VALUES ('Other task')").run().lastInsertRowid;
    await request(app).post(`/tasks/${other}/comments`).send({ user_id: 1, body: 'Elsewhere' });
    const res = await request(app).get(`/tasks/${taskId}/comments`);
    expect(res.body).toEqual([]);
  });

  test('returns 404 when the task does not exist', async () => {
    const res = await request(app).get('/tasks/99999/comments');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Task not found' });
  });
});

describe('POST /tasks/:id/comments', () => {
  test('adds a comment and returns it with the author name', async () => {
    const res = await request(app)
      .post(`/tasks/${taskId}/comments`)
      .send({ user_id: 1, body: 'Looks good' });
    expect(res.status).toBe(201);
    expect(res.body.id).toBeDefined();
    expect(res.body.body).toBe('Looks good');
    expect(res.body.user_id).toBe(1);
    expect(res.body.task_id).toBe(taskId);
    expect(res.body.user_name).toBe('Commenter');
  });

  test('returns 404 when the task does not exist', async () => {
    const res = await request(app)
      .post('/tasks/99999/comments')
      .send({ user_id: 1, body: 'Into the void' });
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Task not found' });
  });

  test('returns 404 for an unknown task even when the comment is also invalid', async () => {
    const res = await request(app).post('/tasks/99999/comments').send({});
    expect(res.status).toBe(404);
  });

  test('returns 400 when the body is missing', async () => {
    const res = await request(app).post(`/tasks/${taskId}/comments`).send({ user_id: 1 });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'body is required' });
  });

  test('rejects a comment with an empty body', async () => {
    const res = await request(app)
      .post(`/tasks/${taskId}/comments`)
      .send({ user_id: 1, body: '   ' });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'body is required' });
  });

  test('returns 400 when the author is missing', async () => {
    const res = await request(app).post(`/tasks/${taskId}/comments`).send({ body: 'Anonymous' });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'user_id is required' });
  });

  test('returns 400 when the author does not exist', async () => {
    const res = await request(app)
      .post(`/tasks/${taskId}/comments`)
      .send({ user_id: 99999, body: 'Ghost writer' });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'user not found' });
  });
});
