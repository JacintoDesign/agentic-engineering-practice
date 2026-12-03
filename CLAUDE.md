# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Taskr API — a REST API for task management (users, projects, tasks, comments, tags). Node.js, Express 5, SQLite via `better-sqlite3`, Jest + supertest. CommonJS modules, no build step, no linter or formatter configured.

The code is layered under `src/`; see Folder structure and Naming conventions below.

## Context files

Read the relevant file before starting work:

- `.claude/context/api-conventions.md` — for any task involving API routes or endpoints.
- `.claude/context/testing-standards.md` — for any task involving tests or test coverage.

## Never do these things

- **Never put SQL, validation or side effects in a route handler.** Handlers parse the request, call one service function, send the response, and forward errors with `next({ status, message })`.
- **Never call `db` outside `src/db/`.** `db.prepare` belongs in `src/db/queries/<resource>.js`; services go through those functions.
- **Never require a route or a service from a queries module, or a route from a service.** Dependencies point one way: routes → services → queries.
- **Never use a lazy `require()` inside a function body.** If one seems necessary, there is a dependency cycle to remove instead.
- **Never add a catch-all helper file.** Put a helper in the specific `src/utils/` module it belongs to, or create a new one named for what it does.
- **Never define the schema anywhere except `src/db/schema.js`.**

If a change can't be made cleanly within these rules, say so and ask rather than picking silently.

## Commands

```bash
npm install
npm run db:seed        # create schema + sample data in taskr.db (no-op if users already exist)
npm run db:reset       # rm -f taskr.db && re-seed (uses `rm`, so needs a POSIX shell)
npm run dev            # node --watch src/index.js, port 3000 (PORT env overrides)
npm start
npm test               # jest
npm run test:watch
```

Single test file or single test:

```bash
npx jest tests/tasks.test.js
npx jest tests/users.test.js -t "returns 409 when email already exists"
```

Environment variables: `PORT` (default 3000), `DB_PATH` (default `taskr.db`), `API_KEY` (default `dev-key`), `NODE_ENV=test` (switches the DB to `:memory:`).

## Folder structure

```
src/
  index.js        builds the app, mounts routers, listens when run directly
  routes/         one file per resource; named router exports
  services/       business logic: validation, existence checks, error mapping, side effects
  db/
    connection.js shared better-sqlite3 connection
    schema.js     createSchema(db) — the only copy of the schema
    seed.js       sample data for taskr.db
    queries/      one file per resource; the only place SQL lives
  middleware/     auth.js, request-logger.js, error-handler.js
  utils/          constants.js, validation.js, pagination.js, http-error.js
tests/            <resource>.test.js
```

Dependencies point one way, and each layer talks only to the one below it:

1. **Routes call services.** A handler in `src/routes/` parses the request, calls one service function and sends the response.
2. **Services call queries.** A function in `src/services/` validates, applies business rules and calls functions in `src/db/queries/`.
3. **Queries call the database connection.** A function in `src/db/queries/` runs prepared statements on `db` from `src/db/connection.js`. Nothing else touches `db`.

There are no `.js` files in the repo root. New code goes in the layer it belongs to, in the file for its resource.

## Naming conventions

- **All files and directories use kebab-case**: `error-handler.js`, `request-logger.js`, `http-error.js`. No camelCase, PascalCase or snake_case file names.
- **A resource uses the same lowercase plural file name in every layer**: `src/routes/tasks.js`, `src/services/tasks.js`, `src/db/queries/tasks.js`. The directory says which layer it is, so no suffixes such as `-service` or `-controller`.
- **Test files are `tests/<resource>.test.js`**, matching the resource file name: `tests/tasks.test.js`.
- **Routers are named exports ending in `Router`**: `tasksRouter`, `taskTagsRouter`.
- **Identifiers in code are camelCase; request and response fields are snake_case**, matching the column names.

## Architecture

**Request flow.** `src/index.js` builds the Express app (JSON body parser → `requestLogger` → routers → `errorHandler`) and exports it without listening unless run directly, which is how supertest uses it.

**Routers and where they mount** (all registered in `src/index.js`):

| Mount path | Router | File |
|---|---|---|
| `/` | `healthRouter` (`GET /`, `GET /health`) | `routes/health.js` |
| `/webhooks` | `webhooksRouter` | `routes/webhooks.js` |
| `/users` | `usersRouter` | `routes/users.js` |
| `/projects` | `projectsRouter` | `routes/projects.js` |
| `/tasks/:id/comments` | `commentsRouter` | `routes/comments.js` |
| `/tasks/:id/tags` | `taskTagsRouter` | `routes/tags.js` |
| `/tasks` | `tasksRouter` | `routes/tasks.js` |
| `/tags` | `tagsRouter` | `routes/tags.js` |

The two nested routers are created with `mergeParams: true`, so `req.params.id` is the task id. They are mounted before `/tasks`.

**Services.** A service may use any queries module (the tasks service checks projects and users; the projects service counts tasks for `stats`). Services throw `httpError(status, message)` from `src/utils/http-error.js`. `services/users.js` sends the welcome email through `services/email.js`, a stub that logs and resolves. `services/tasks.js` `getTaskById` returns the task with `tags` and `comments` embedded.

**Database.** `src/db/connection.js` opens a single shared `better-sqlite3` connection at import time, with WAL mode and `foreign_keys = ON`. All queries are synchronous prepared statements. Because foreign keys are enforced and no `ON DELETE` behaviour is declared, deleting a user, project or task that is still referenced throws and surfaces as a 500.

**Schema.** `src/db/schema.js` is used by both `src/db/seed.js` and the tests. There are no migrations. Task `status` is constrained to `active | completed | archived` both by a `CHECK` constraint and by `VALID_TASK_STATUSES` in `src/utils/constants.js`.

**Auth.** `src/middleware/auth.js` is a placeholder `x-api-key` header check. It is applied only to `DELETE /users/:id` and `DELETE /projects/:id`; every other route, including `DELETE /tasks/:id`, is open.

**Errors.** Handlers catch and call `next({ status: err.status || 500, message: err.message })`; `errorHandler` responds with `{ error: "<message>" }`. Unique-constraint violations are detected in services by checking `err.message.includes('UNIQUE')` and mapped to 409.

**Conventions.** Request and response bodies use snake_case (`project_id`, `assignee_id`, `page_size`), matching the column names. `PUT` endpoints do partial updates: any field left `undefined` keeps its existing value. `PUT /tasks/:id` manages `completed_at` itself — set on transition to `completed`, cleared when status moves away. `GET /tasks` pages with `paginate` from `src/utils/pagination.js` (default 20, max 100).

## Known behaviour gaps

These are pinned by tests. Changing one is a behaviour change, not a cleanup:

- `PUT /users/:id` does not validate the email and returns 500 (not 409) on a duplicate.
- `DELETE /tasks/:id` requires no API key.
- `POST /projects` does not check that `owner_id` exists (unknown owner → 500).
- `PUT /tasks/:id` does not check that `project_id` or `assignee_id` exist.
- `POST /webhooks/task-update` only logs the payload.

## Tests

Test files are named `tests/<resource>.test.js`; Jest's `testMatch` only picks up `tests/*.test.js`, so any other name silently won't run.

Each test file sets `process.env.NODE_ENV = 'test'` **before** requiring the app, so the connection opens `:memory:`. It then calls `createSchema(db)` from `src/db/schema.js` in `beforeAll` and deletes all rows in `beforeEach`, child tables first to satisfy foreign keys. Tests seed rows by writing to `db` directly as well as through the API. Authenticated deletes send `x-api-key: dev-key`.
