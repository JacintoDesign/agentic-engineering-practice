# Testing standards: writing tests for the Taskr API

Follow these instructions whenever you write or change tests.

## Rules

1. **Name test files `<resource>.test.js`, in lowercase**: `tests/tasks.test.js`, `tests/comments.test.js`. Jest only runs files matching `tests/*.test.js`, so any other name silently will not run.
2. **Use Jest and supertest against an in-memory SQLite database.** Tests must not depend on `taskr.db`, a running server, seed data, or any other external setup.
3. **Cover the happy path and at least two error cases for each endpoint.** Typical error cases: missing or invalid required field (400), unknown id (404), duplicate value (409), missing or wrong API key (401).
4. **Write test descriptions in plain English that say what the endpoint does**, not how it is implemented.
5. **The whole suite must run with `npm test` and nothing else** — no seeding, no environment variables to set by hand, no manual steps.

## Test descriptions

Describe behaviour a client of the API would recognise.

| Good | Avoid |
|---|---|
| `creates a task and returns it with status active` | `inserts a row into the tasks table` |
| `returns 404 when the task does not exist` | `getTaskById returns null` |
| `rejects a comment with an empty body` | `isNonEmptyString check fails` |

## Setup pattern

`src/db/connection.js` opens `:memory:` when `NODE_ENV` is `test`, so set it **before** requiring the app. Create the schema once, and clear all tables before each test (child tables first, because foreign keys are enforced).

```js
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
});

describe('POST /tasks', () => {
  test('creates a task and returns it with status active', async () => {
    const res = await request(app).post('/tasks').send({ title: 'Write report' });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Write report');
    expect(res.body.status).toBe('active');
  });

  test('returns 400 when the title is missing', async () => {
    const res = await request(app).post('/tasks').send({ description: 'No title' });
    expect(res.status).toBe(400);
  });

  test('returns 400 when the project does not exist', async () => {
    const res = await request(app).post('/tasks').send({ title: 'Orphan', project_id: 99999 });
    expect(res.status).toBe(400);
  });
});
```

Each test must create the data it needs and must not rely on another test having run first.

## Checklist

- [ ] File is `tests/<resource>.test.js`, lowercase
- [ ] `NODE_ENV` set to `test` before the app is required
- [ ] Every endpoint has one happy-path test and at least two error-case tests
- [ ] Descriptions read as plain-English behaviour
- [ ] `npm test` passes from a clean checkout after `npm install`
