const request = require('supertest');
const createApp = require('../server');

let app;
let initial;

beforeEach(async () => {
  app = createApp();
  initial = (await request(app).get('/tasks').expect(200)).body;
});

describe('GET /tasks', () => {
  test('lists sample tasks with titles and priorities', () => {
    expect(initial.length).toBeGreaterThan(0);
    for (const task of initial) {
      expect(task).toEqual({
        id: expect.any(Number),
        title: expect.stringMatching(/\S/),
        priority: expect.stringMatching(/^(low|medium|high)$/)
      });
    }
  });
});

describe('POST /tasks', () => {
  test('adds a task with a unique ID and trims the title', async () => {
    const { body } = await request(app).post('/tasks')
      .send({ title: ' Read ', priority: 'low' }).expect(201);
    expect(body).toEqual({ id: expect.any(Number), title: 'Read', priority: 'low' });
    expect(initial.map(task => task.id)).not.toContain(body.id);
    await request(app).get('/tasks').expect(200, [...initial, body]);
  });

  test.each([
    ['blank title', ' ', 'low', '请输入任务标题'],
    ['unknown priority', 'Read', 'urgent', '请选择有效的优先级']
  ])('rejects a %s without adding a task', async (_, title, priority, error) => {
    await request(app).post('/tasks').send({ title, priority }).expect(400, { error });
    await request(app).get('/tasks').expect(200, initial);
  });
});

describe('DELETE /tasks/:id', () => {
  test('removes only the selected task', async () => {
    await request(app).delete('/tasks/' + initial[0].id).expect(200, { deleted: true });
    await request(app).get('/tasks').expect(200, initial.slice(1));
  });

  test.each([
    ['1abc', 400, '任务 ID 无效'],
    ['99999', 404, '任务不存在']
  ])('rejects ID %s without removing tasks', async (id, status, error) => {
    await request(app).delete('/tasks/' + id).expect(status, { error });
    await request(app).get('/tasks').expect(200, initial);
  });
});
