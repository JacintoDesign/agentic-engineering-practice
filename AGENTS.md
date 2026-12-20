# Repository Guidelines

## Context Loading（按需加载）

开始任务时先按下表选择文档，只读取相关章节。跨领域任务合并所需文档，按需追踪源码链接，不默认加载整个目录。例如修改任务删除权限并补测试时，读取 API、安全和测试规范。

| 任务 | 读取文档 |
| --- | --- |
| 新增或修改 API、请求响应、路由 | [API 约定](context/api-conventions.md) |
| 修改表结构、SQL、索引、事务或迁移 | [数据库](context/database.md) |
| 架构设计、模块拆分或重构 | [架构](context/architecture.md) |
| 编写或评审 JavaScript、命名与注释 | [编码规范](context/coding-standards.md) |
| 编写或修改测试代码 | 动手前必须先阅读[测试编写规范](context/testing-standards.md) |
| 编写测试、诊断失败或运行验证 | [测试与验证](context/testing.md) |
| 身份认证、授权、敏感数据或其他安全问题 | [安全](context/security.md) |
| Git 分支、提交、推送、PR 或回滚 | [Git 工作流](context/git-workflow.md) |

当前无前端。首次引入前端时，根据实际技术栈创建 `context/frontend.md` 并将其加入上表。此后开发前端时按需读取该文档。

架构或开发规范发生重大变化时，在同一任务中同步更新相关文档和本索引，检查相对链接。每项细则集中维护在所属文档，其他文档通过链接引用。区分已实现行为、强制规则与改进建议。

## Folder Structure

Taskr is a Node.js REST API backed by SQLite. Root `index.js` starts the server and exports the Express app assembled in `src/app.js`.

Keep dependencies flowing in one direction. Routes call services, services call queries, and queries use the shared SQLite connection.

- `src/routes/` handles HTTP requests and responses. Register each resource router in `src/routes/index.js`.
- `src/services/` contains business rules and combines query results. For example, `task-service.js` assembles tasks with comments and tags.
- `src/db/queries/` groups parameterized SQL by resource. Import the database from `src/db/connection.js`, which uses `DB_PATH` or `taskr.db`.
- `src/db/schema.js` defines the schema shared by tests and `src/db/seed.js`.
- `src/middleware/` handles authentication, logging, and errors.
- `src/utils/` provides shared validation and pagination helpers. Keep configuration in `src/config.js`.

## Local Development

Run commands from the repository root. No build step is required.

- `npm install` installs runtime and test dependencies.
- `npm run db:seed` creates the schema and loads sample data.
- `npm run dev` starts the server with file watching. Check `http://localhost:3000/health`.
- `npm start` runs the server without watching files.
- `npm run db:reset` deletes `taskr.db` and reseeds it. Use it only when local data is disposable.

## Naming Conventions and Coding Style

Use kebab-case for all filenames, including tests and helpers. Use plural resource names for routes and queries (`tasks.js`) and singular names with a `-service` suffix for services (`task-service.js`).

Use CommonJS (`require` and `module.exports`), two-space indentation, single quotes, and semicolons. Use camelCase for JavaScript helpers such as `getUserById` and snake_case for database columns such as `project_id`. Bind query values with SQLite placeholders. No formatter or linter is configured.

## Testing

Run `npm test` for the full Jest suite or `npm run test:watch` during development. To focus on tasks, run `npm test -- tests/tasks.test.js`.

Place new suites directly under `tests/` using `<resource>.test.js`. Import `./helpers/setup-db` for Supertest, the app and a reset in-memory database. Add resource fixtures in `beforeEach`. Assert status codes and response bodies for success and error cases. No coverage threshold is configured.

## Verification（自动化验证）

1. Proactively run the `$verify-app` skill after every major code change.
2. Complete verification of the changes to be committed before running `git commit`.
3. Do not commit if any test fails.
4. If verification fails, identify the cause, fix the code, and rerun verification.
5. Never delete or skip tests, weaken assertions, lower testing standards, or otherwise bypass checks to make verification pass.
6. If verification cannot be completed, clearly explain why.
7. After verification, provide a test report and list any items that remain unverified.
8. Do not commit or push code without user authorization.

Keep the Stop hook in `.codex/hooks.json` fast. It appends only local timestamps and changed paths to `.codex/hook.log`. Run the full suite through `$verify-app` before committing.

## Commits and Pull Requests

The history contains only the initial commit. Follow the repository’s `commit-push-pr` skill for English Conventional Commits with imperative subjects, such as `fix(tasks): reject unknown assignees`.

In each PR, explain the behavior change, link relevant issues, and report test results. For API changes, include a sample request and expected response.
