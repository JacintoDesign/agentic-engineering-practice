# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Taskr API — a REST API for task management (users, projects, tasks, comments, tags). Node.js, Express 5, SQLite via `better-sqlite3`, Jest + supertest. CommonJS modules, no build step, no linter or formatter configured.

The repo is a starter state for agentic engineering practice. **It has intentional structural problems that will be addressed in a future refactor.** They are labelled in code comments (`TODO`, "belongs in ...", "Do not use") and described under Architecture below. That section documents the current state, not a design to follow.

When working here:

- **Don't reinforce the bad patterns.** New code should not copy them just because the surrounding code does. Specifically, avoid adding: more inline SQL and validation to `routes.js`, new lazy `require()` calls or cross-module cycles, helpers in the wrong module (e.g. functions in `misc/constants.js`, queries in `DB.js`), side effects such as email inside controllers, further copies of the schema or of logic that already exists in a helper, new files in `misc/`, or new inconsistently named files.
- **Don't do the refactor piecemeal either.** Leave existing problem code in place unless the task is to fix it; a half-migrated structure (as with `UserController.js`) is one of the problems.
- If a change can't be made cleanly without either copying a bad pattern or restructuring existing code, say so and ask rather than picking silently.

## Context files

Read the relevant file before starting work:

- `.claude/context/api-conventions.md` — for any task involving API routes or endpoints.
- `.claude/context/testing-standards.md` — for any task involving tests or test coverage.

## Never do these things

- **Never add new route logic to `routes.js`.** It is already too large. Any new routes belong in a dedicated route file.
- **Never add new utility functions to `utils.js`** without first checking whether they belong in a more specific module.
- **Never import from files in the `misc/` directory.** That code is dead and scheduled for removal. (`index.js` and `routes.js` still import `PORT` and `VALID_TASK_STATUSES` from `misc/constants.js`; those imports predate this rule — don't add more.)

## Commands

```bash
npm install
npm run db:seed        # create schema + sample data in taskr.db (no-op if users already exist)
npm run db:reset       # rm -f taskr.db && re-seed (uses `rm`, so needs a POSIX shell)
npm run dev            # node --watch index.js, port 3000 (PORT env overrides)
npm start
npm test               # jest
npm run test:watch
```

Single test file or single test:

```bash
npx jest tests/tasks.test.js
npx jest tests/userTest.js -t "returns 409 when email already exists"
```

Environment variables: `PORT` (default 3000), `DB_PATH` (default `taskr.db`), `API_KEY` (default `dev-key`), `NODE_ENV=test` (switches the DB to `:memory:`).

## Architecture

All files live flat in the repo root; there is no `src/`.

**Request flow.** `index.js` builds the Express app (JSON body parser → `requestLogger` → routes → `errorHandler`) and exports it without listening unless run directly, which is how supertest uses it. Two routes are defined in `index.js` itself (`GET /`, `POST /webhooks/task-update`); everything else is in `routes.js`.

**`routes.js` is the application.** One router holds every resource, with validation and SQL inline in each handler. There is no service or repository layer. The exceptions:

- Users delegate to `UserController.js` (the only controller). `createUser` also sends the welcome email via `sendEmail.js`, which is a stub that logs and resolves.
- Task listing and task detail go through `get-tasks.js`. `getTaskById` returns the task with `tags` and `comments` embedded.
- `GET /projects/:id` adds `stats` from `projectHelpers.js`.

**Circular dependency.** `routes.js` and `projectHelpers.js` require each other. It works only because both sides use lazy `require()` inside function bodies, and `routes.js` attaches `getTasksForProject` to the exported router (`module.exports.getTasksForProject`). Hoisting either require to the top of the file breaks module loading.

**Database.** `DB.js` (capitalised — match the case in `require('./DB')`) opens a single shared `better-sqlite3` connection at import time, with WAL mode and `foreign_keys = ON`. All queries are synchronous prepared statements. Because foreign keys are enforced and no `ON DELETE` behaviour is declared, deleting a user or project that is still referenced throws.

**Schema lives in two places** that must be kept in sync by hand: `db/seed.js` (real database) and `tests/schema.js` (test database). There are no migrations. Task `status` is constrained to `active | completed | archived` both by a `CHECK` constraint and by `VALID_TASK_STATUSES` in `misc/constants.js`.

**Auth.** `auth.js` is a placeholder `x-api-key` header check. It is applied only to `DELETE /users/:id` and `DELETE /projects/:id`; every other route, including `DELETE /tasks/:id`, is open.

**Errors.** Handlers respond with `{ error: "<message>" }` directly. Thrown errors carrying a `.status` property are honoured by both the per-route catch blocks and the global `errorHandler`. Unique-constraint violations are detected by checking `err.message.includes('UNIQUE')` and mapped to 409.

**Conventions in handlers.** Request and response bodies use snake_case (`project_id`, `assignee_id`, `page_size`), matching the column names. `PUT` handlers do partial updates: any field left `undefined` keeps its existing value. `PUT /tasks/:id` manages `completed_at` itself — set on transition to `completed`, cleared when status moves away.

**Dead and duplicate code.** `misc/oldRoutes.js` and `misc/temp.js` are unused and export nothing. `paginate` and `formatError` in `misc/constants.js`, the query helpers exported from `DB.js`, and several functions in `utils.js` and `projectHelpers.js` have no callers; `GET /tasks` re-implements pagination inline instead of calling `paginate`. Check for callers before assuming a helper is live.

## Tests

**Naming: test files should follow the pattern `<resource>.test.js`** (e.g. `tasks.test.js`, `comments.test.js`). The current inconsistent naming in `tests/` (`userTest.js`, `test-projects.js`) is a known problem that will be standardized; don't copy those names for new files.

Jest only picks up files matching the explicit `testMatch` list in `package.json`: `tests/*.test.js`, plus `tests/userTest.js` and `tests/test-projects.js` by name. A file that doesn't follow the `<resource>.test.js` pattern will silently not run.

Each test file sets `process.env.NODE_ENV = 'test'` **before** requiring the app, so `DB.js` opens `:memory:`. It then calls `createSchema(db)` in `beforeAll` and deletes all rows in `beforeEach`, child tables first to satisfy foreign keys. Tests seed rows by writing to `db` directly as well as through the API. Authenticated deletes send `x-api-key: dev-key`.
