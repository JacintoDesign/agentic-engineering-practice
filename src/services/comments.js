const commentQueries = require('../db/queries/comments');
const taskQueries = require('../db/queries/tasks');
const userQueries = require('../db/queries/users');
const { httpError } = require('../utils/http-error');
const { isNonEmptyString } = require('../utils/validation');

function listComments(taskId) {
  if (!taskQueries.findById(taskId)) throw httpError(404, 'Task not found');
  return commentQueries.findByTaskId(taskId);
}

function addComment(taskId, { user_id, body }) {
  if (!taskQueries.findById(taskId)) throw httpError(404, 'Task not found');
  if (!body || !isNonEmptyString(body)) throw httpError(400, 'body is required');
  if (!user_id) throw httpError(400, 'user_id is required');
  if (!userQueries.findById(parseInt(user_id))) throw httpError(400, 'user not found');

  const id = commentQueries.insert({ task_id: taskId, user_id: parseInt(user_id), body });
  return commentQueries.findById(id);
}

module.exports = { listComments, addComment };
