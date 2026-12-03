process.env.NODE_ENV = 'test';

const request = require('supertest');
const app = require('../src/index');
const { db } = require('../src/db/connection');
const { createSchema } = require('../src/db/schema');

beforeAll(() => {
  createSchema(db);
});

beforeEach(() => {
  db.exec('DELETE FROM task_tags; DELETE FROM comments; DELETE FROM tasks; DELETE FROM projects; DELETE FROM users; DELETE FROM tags;');
  db.prepare('INSERT INTO users (id, name, email) VALUES (1, ?, ?)').run('Test User', 'test@example.com');
  db.prepare('INSERT INTO projects (id, name) VALUES (1, ?)').run('Test Project');
});

describe('GET /tasks', () => {
  test('returns empty array when no tasks', async () => {
    const res = await request(app).get('/tasks');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('returns all tasks', async () => {
    db.prepare("INSERT INTO tasks (title, status) VALUES ('Task A', 'active')").run();
    db.prepare("INSERT INTO tasks (title, status) VALUES ('Task B', 'completed')").run();
    const res = await request(app).get('/tasks');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });

  test('filters by ?status=active', async () => {
    db.prepare("INSERT INTO tasks (title, status) VALUES ('Active Task', 'active')").run();
    db.prepare("INSERT INTO tasks (title, status) VALUES ('Done Task', 'completed')").run();
    const res = await request(app).get('/tasks?status=active');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].title).toBe('Active Task');
  });

  test('filters by ?status=completed', async () => {
    db.prepare("INSERT INTO tasks (title, status) VALUES ('Active Task', 'active')").run();
    db.prepare("INSERT INTO tasks (title, status) VALUES ('Done Task', 'completed')").run();
    const res = await request(app).get('/tasks?status=completed');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].title).toBe('Done Task');
  });

  test('returns 400 for invalid status value', async () => {
    const res = await request(app).get('/tasks?status=invalid');
    expect(res.status).toBe(400);
  });
});

describe('POST /tasks', () => {
  test('creates a task with valid data', async () => {
    const res = await request(app)
      .post('/tasks')
      .send({ title: 'New Task', description: 'Do the thing' });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('New Task');
    expect(res.body.status).toBe('active');
    expect(res.body.id).toBeDefined();
  });

  test('creates a task assigned to a project', async () => {
    const res = await request(app)
      .post('/tasks')
      .send({ title: 'Project Task', project_id: 1 });
    expect(res.status).toBe(201);
    expect(res.body.project_id).toBe(1);
  });

  test('returns 400 when title is missing', async () => {
    const res = await request(app)
      .post('/tasks')
      .send({ description: 'No title here' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when title is empty string', async () => {
    const res = await request(app)
      .post('/tasks')
      .send({ title: '   ' });
    expect(res.status).toBe(400);
  });
});

describe('GET /tasks/:id', () => {
  test('returns task by id', async () => {
    const result = db.prepare("INSERT INTO tasks (title) VALUES ('Find Me')").run();
    const res = await request(app).get(`/tasks/${result.lastInsertRowid}`);
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Find Me');
    expect(res.body.tags).toBeDefined();
    expect(res.body.comments).toBeDefined();
  });

  test('returns 404 for unknown id', async () => {
    const res = await request(app).get('/tasks/99999');
    expect(res.status).toBe(404);
  });
});

describe('PUT /tasks/:id', () => {
  test('updates task status to completed', async () => {
    const result = db.prepare("INSERT INTO tasks (title, status) VALUES ('Update Me', 'active')").run();
    const taskId = result.lastInsertRowid;
    const res = await request(app)
      .put(`/tasks/${taskId}`)
      .send({ status: 'completed' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('completed');
    expect(res.body.completed_at).not.toBeNull();
  });

  test('updates task title', async () => {
    const result = db.prepare("INSERT INTO tasks (title) VALUES ('Old Title')").run();
    const taskId = result.lastInsertRowid;
    const res = await request(app)
      .put(`/tasks/${taskId}`)
      .send({ title: 'New Title' });
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('New Title');
  });

  test('returns 404 for unknown id', async () => {
    const res = await request(app).put('/tasks/99999').send({ title: 'Ghost' });
    expect(res.status).toBe(404);
  });

  test('returns 400 for invalid status', async () => {
    const result = db.prepare("INSERT INTO tasks (title) VALUES ('Status Test')").run();
    const res = await request(app)
      .put(`/tasks/${result.lastInsertRowid}`)
      .send({ status: 'bogus' });
    expect(res.status).toBe(400);
  });
});

describe('DELETE /tasks/:id', () => {
  test('deletes a task', async () => {
    const result = db.prepare("INSERT INTO tasks (title) VALUES ('Delete Me')").run();
    const taskId = result.lastInsertRowid;
    const res = await request(app).delete(`/tasks/${taskId}`);
    expect(res.status).toBe(200);
    expect(res.body.deleted).toBe(true);

    const check = await request(app).get(`/tasks/${taskId}`);
    expect(check.status).toBe(404);
  });

  test('returns 404 when task does not exist', async () => {
    const res = await request(app).delete('/tasks/99999');
    expect(res.status).toBe(404);
  });
});

describe('GET /tasks filtering and paging', () => {
  test('returns the status options in the error for an invalid status', async () => {
    const res = await request(app).get('/tasks?status=invalid');
    expect(res.body).toEqual({ error: 'status must be one of: active, completed, archived' });
  });

  test('filters by assignee', async () => {
    db.prepare("INSERT INTO tasks (title, assignee_id) VALUES ('Mine', 1)").run();
    db.prepare("INSERT INTO tasks (title) VALUES ('Nobody')").run();
    const res = await request(app).get('/tasks?assignee_id=1');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].title).toBe('Mine');
  });

  test('combines status and project filters', async () => {
    db.prepare("INSERT INTO tasks (title, status, project_id) VALUES ('Match', 'active', 1)").run();
    db.prepare("INSERT INTO tasks (title, status, project_id) VALUES ('Wrong status', 'completed', 1)").run();
    db.prepare("INSERT INTO tasks (title, status) VALUES ('Wrong project', 'active')").run();
    const res = await request(app).get('/tasks?status=active&project_id=1');
    expect(res.body).toHaveLength(1);
    expect(res.body[0].title).toBe('Match');
  });

  test('returns 20 tasks per page by default', async () => {
    const insert = db.prepare('INSERT INTO tasks (title) VALUES (?)');
    for (let i = 0; i < 25; i++) insert.run(`Task ${i}`);
    const res = await request(app).get('/tasks');
    expect(res.body).toHaveLength(20);
  });

  test('pages through tasks with page and page_size', async () => {
    const insert = db.prepare('INSERT INTO tasks (title) VALUES (?)');
    for (let i = 0; i < 5; i++) insert.run(`Task ${i}`);
    const first = await request(app).get('/tasks?page=1&page_size=2');
    const third = await request(app).get('/tasks?page=3&page_size=2');
    const beyond = await request(app).get('/tasks?page=4&page_size=2');
    expect(first.body).toHaveLength(2);
    expect(third.body).toHaveLength(1);
    expect(beyond.body).toEqual([]);
  });

  test('caps page_size at 100', async () => {
    const insert = db.prepare('INSERT INTO tasks (title) VALUES (?)');
    for (let i = 0; i < 105; i++) insert.run(`Task ${i}`);
    const res = await request(app).get('/tasks?page_size=500');
    expect(res.body).toHaveLength(100);
  });
});

describe('POST /tasks validation', () => {
  test('returns 400 when the project does not exist', async () => {
    const res = await request(app).post('/tasks').send({ title: 'Orphan', project_id: 99999 });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'project not found' });
  });

  test('returns 400 when the assignee does not exist', async () => {
    const res = await request(app).post('/tasks').send({ title: 'Unowned', assignee_id: 99999 });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'assignee not found' });
  });

  test('creates a task with an assignee and due date', async () => {
    const res = await request(app)
      .post('/tasks')
      .send({ title: 'Full task', assignee_id: 1, project_id: 1, due_date: '2026-12-31' });
    expect(res.status).toBe(201);
    expect(res.body.assignee_id).toBe(1);
    expect(res.body.due_date).toBe('2026-12-31');
    expect(res.body.description).toBeNull();
    expect(res.body.completed_at).toBeNull();
  });

  test('reports the missing title in the error', async () => {
    const res = await request(app).post('/tasks').send({});
    expect(res.body).toEqual({ error: 'title is required' });
  });
});

describe('GET /tasks/:id details', () => {
  test('includes the tags and comments of the task', async () => {
    const taskId = db.prepare("INSERT INTO tasks (title) VALUES ('Detailed')").run().lastInsertRowid;
    const tagId = db.prepare("INSERT INTO tags (name) VALUES ('bug')").run().lastInsertRowid;
    db.prepare('INSERT INTO task_tags (task_id, tag_id) VALUES (?, ?)').run(taskId, tagId);
    db.prepare("INSERT INTO comments (task_id, user_id, body) VALUES (?, 1, 'Noted')").run(taskId);

    const res = await request(app).get(`/tasks/${taskId}`);
    expect(res.body.tags).toEqual([{ id: tagId, name: 'bug' }]);
    expect(res.body.comments).toHaveLength(1);
    expect(res.body.comments[0].body).toBe('Noted');
    expect(res.body.comments[0].user_name).toBe('Test User');
  });

  test('returns empty tags and comments for a bare task', async () => {
    const taskId = db.prepare("INSERT INTO tasks (title) VALUES ('Bare')").run().lastInsertRowid;
    const res = await request(app).get(`/tasks/${taskId}`);
    expect(res.body.tags).toEqual([]);
    expect(res.body.comments).toEqual([]);
  });

  test('reports an unknown task in the error', async () => {
    const res = await request(app).get('/tasks/99999');
    expect(res.body).toEqual({ error: 'Task not found' });
  });
});

describe('PUT /tasks/:id completion and partial updates', () => {
  test('clears completed_at when a completed task is reopened', async () => {
    const taskId = db.prepare("INSERT INTO tasks (title) VALUES ('Reopen me')").run().lastInsertRowid;
    await request(app).put(`/tasks/${taskId}`).send({ status: 'completed' });
    const res = await request(app).put(`/tasks/${taskId}`).send({ status: 'active' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('active');
    expect(res.body.completed_at).toBeNull();
  });

  test('keeps completed_at when a completed task is edited', async () => {
    const taskId = db.prepare("INSERT INTO tasks (title) VALUES ('Done')").run().lastInsertRowid;
    const done = await request(app).put(`/tasks/${taskId}`).send({ status: 'completed' });
    const res = await request(app).put(`/tasks/${taskId}`).send({ title: 'Done and renamed' });
    expect(res.body.status).toBe('completed');
    expect(res.body.completed_at).toBe(done.body.completed_at);
  });

  test('keeps fields that are not sent', async () => {
    const created = await request(app)
      .post('/tasks')
      .send({ title: 'Partial', description: 'Keep me', project_id: 1, assignee_id: 1, due_date: '2026-12-31' });
    const res = await request(app).put(`/tasks/${created.body.id}`).send({ title: 'Renamed' });
    expect(res.body.title).toBe('Renamed');
    expect(res.body.description).toBe('Keep me');
    expect(res.body.project_id).toBe(1);
    expect(res.body.assignee_id).toBe(1);
    expect(res.body.due_date).toBe('2026-12-31');
    expect(res.body.status).toBe('active');
  });

  test('returns 404 before validating the status of an unknown task', async () => {
    const res = await request(app).put('/tasks/99999').send({ status: 'bogus' });
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Task not found' });
  });
});

describe('DELETE /tasks/:id access', () => {
  test('deletes a task without an API key', async () => {
    const taskId = db.prepare("INSERT INTO tasks (title) VALUES ('Open delete')").run().lastInsertRowid;
    const res = await request(app).delete(`/tasks/${taskId}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ deleted: true });
  });

  test('returns 500 when the task still has comments', async () => {
    const taskId = db.prepare("INSERT INTO tasks (title) VALUES ('Discussed')").run().lastInsertRowid;
    db.prepare("INSERT INTO comments (task_id, user_id, body) VALUES (?, 1, 'Still here')").run(taskId);
    const res = await request(app).delete(`/tasks/${taskId}`);
    expect(res.status).toBe(500);
    expect(res.body.error).toBeDefined();
  });
});
