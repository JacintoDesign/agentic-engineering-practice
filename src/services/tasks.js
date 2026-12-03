const taskQueries = require('../db/queries/tasks');
const projectQueries = require('../db/queries/projects');
const userQueries = require('../db/queries/users');
const tagQueries = require('../db/queries/tags');
const commentQueries = require('../db/queries/comments');
const { VALID_TASK_STATUSES } = require('../utils/constants');
const { httpError } = require('../utils/http-error');
const { paginate } = require('../utils/pagination');
const { isNonEmptyString } = require('../utils/validation');

function assertValidStatus(status) {
  if (status && !VALID_TASK_STATUSES.includes(status)) {
    throw httpError(400, `status must be one of: ${VALID_TASK_STATUSES.join(', ')}`);
  }
}

function listTasks({ status, project_id, assignee_id, page, page_size }) {
  assertValidStatus(status);

  const { limit, offset } = paginate(page, page_size);
  return taskQueries.findAll({
    status: status || undefined,
    projectId: project_id ? parseInt(project_id) : undefined,
    assigneeId: assignee_id ? parseInt(assignee_id) : undefined,
    limit,
    offset
  });
}

function createTask({ title, description, project_id, assignee_id, due_date }) {
  if (!title || !isNonEmptyString(title)) throw httpError(400, 'title is required');
  if (project_id && !projectQueries.findById(parseInt(project_id))) {
    throw httpError(400, 'project not found');
  }
  if (assignee_id && !userQueries.findById(parseInt(assignee_id))) {
    throw httpError(400, 'assignee not found');
  }

  const id = taskQueries.insert({
    title,
    description: description || null,
    project_id: project_id ? parseInt(project_id) : null,
    assignee_id: assignee_id ? parseInt(assignee_id) : null,
    due_date: due_date || null
  });
  return taskQueries.findById(id);
}

function getTaskById(id) {
  const task = taskQueries.findById(id);
  if (!task) throw httpError(404, 'Task not found');

  task.tags = tagQueries.findByTaskId(id);
  task.comments = commentQueries.findByTaskId(id);
  return task;
}

function updateTask(id, data) {
  const existing = taskQueries.findById(id);
  if (!existing) throw httpError(404, 'Task not found');

  const { title, description, status, project_id, assignee_id, due_date } = data;
  assertValidStatus(status);

  const updatedStatus = status !== undefined ? status : existing.status;
  let completedAt = existing.completed_at;
  if (updatedStatus !== 'completed') {
    completedAt = null;
  } else if (existing.status !== 'completed') {
    completedAt = new Date().toISOString();
  }

  taskQueries.update(id, {
    title: title !== undefined ? title : existing.title,
    description: description !== undefined ? description : existing.description,
    status: updatedStatus,
    project_id: project_id !== undefined ? project_id : existing.project_id,
    assignee_id: assignee_id !== undefined ? assignee_id : existing.assignee_id,
    due_date: due_date !== undefined ? due_date : existing.due_date,
    completed_at: completedAt
  });
  return taskQueries.findById(id);
}

function deleteTask(id) {
  if (taskQueries.remove(id) === 0) throw httpError(404, 'Task not found');
  return { deleted: true };
}

module.exports = { listTasks, createTask, getTaskById, updateTask, deleteTask };
