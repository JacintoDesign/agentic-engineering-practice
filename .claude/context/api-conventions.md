# API conventions: adding a new endpoint to the Taskr API

Follow these instructions whenever you add a new API endpoint.

The app is layered under `src/`: route files in `src/routes/`, business logic in `src/services/`, SQL in `src/db/queries/`, and the app entry point at `src/index.js`.

## Rules

1. **Routes go in a dedicated file in `src/routes/`.** One file per resource.
2. **Name the file after the resource, lowercase plural**: `src/routes/tasks.js`, `src/routes/comments.js`, `src/routes/tags.js`.
3. **Each route file exports a named Express router** — not a default export.
4. **Handlers contain no business logic.** Every route handler calls a corresponding function in `src/services/` and only translates between HTTP and that call: read params/body, call the service, send the response. No SQL, validation rules, or side effects in the handler.
5. **Services contain no SQL.** A service calls functions in `src/db/queries/<resources>.js`; `db.prepare` appears only there. Services signal failures by throwing `httpError(status, message)` from `src/utils/http-error.js`.
6. **Pass errors to Express's `next` function** as an object with a status code and a message: `next({ status: 404, message: 'Task not found' })`. Do not send error responses from the handler directly.
7. **Register every router in `src/index.js`** using `app.use` with the resource path and the imported router.

## Example

`src/routes/tasks.js`

```js
const express = require('express');
const taskService = require('../services/tasks');

const tasksRouter = express.Router();

tasksRouter.get('/:id', (req, res, next) => {
  try {
    const task = taskService.getTaskById(Number(req.params.id));
    if (!task) {
      return next({ status: 404, message: 'Task not found' });
    }
    res.json(task);
  } catch (err) {
    next({ status: err.status || 500, message: err.message });
  }
});

module.exports = { tasksRouter };
```

`src/index.js`

```js
const { tasksRouter } = require('./routes/tasks');

app.use('/tasks', tasksRouter);
```

Because the router is mounted at the resource path, paths inside the route file are relative to it (`/`, `/:id`), not the full path.

## Checklist for a new endpoint

- [ ] Route defined in `src/routes/<resources>.js` (lowercase plural), on a named exported router
- [ ] Handler delegates to a function in `src/services/`
- [ ] SQL lives in `src/db/queries/`, called only from the service
- [ ] All error paths call `next({ status, message })`
- [ ] Router registered in `src/index.js` with `app.use('/<resources>', <resources>Router)`
- [ ] Tests in `tests/<resource>.test.js`
