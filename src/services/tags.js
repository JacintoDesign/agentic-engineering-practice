const tagQueries = require('../db/queries/tags');
const taskQueries = require('../db/queries/tasks');
const { httpError } = require('../utils/http-error');
const { isNonEmptyString } = require('../utils/validation');

function isUniqueViolation(err) {
  return Boolean(err.message && err.message.includes('UNIQUE'));
}

function listTags() {
  return tagQueries.findAll();
}

function createTag({ name }) {
  if (!name || !isNonEmptyString(name)) throw httpError(400, 'name is required');

  try {
    const id = tagQueries.insert(name.toLowerCase().trim());
    return tagQueries.findById(id);
  } catch (err) {
    if (isUniqueViolation(err)) throw httpError(409, 'tag already exists');
    throw err;
  }
}

function addTagToTask(taskId, { tag_id }) {
  if (!taskQueries.findById(taskId)) throw httpError(404, 'Task not found');
  if (!tag_id) throw httpError(400, 'tag_id is required');
  if (!tagQueries.findById(parseInt(tag_id))) throw httpError(404, 'Tag not found');

  try {
    tagQueries.addToTask(taskId, parseInt(tag_id));
  } catch (err) {
    if (isUniqueViolation(err)) throw httpError(409, 'tag already applied to this task');
    throw err;
  }
  return { task_id: taskId, tag_id: parseInt(tag_id) };
}

function removeTagFromTask(taskId, tagId) {
  if (tagQueries.removeFromTask(taskId, tagId) === 0) {
    throw httpError(404, 'Tag not applied to this task');
  }
  return { deleted: true };
}

module.exports = { listTags, createTag, addTagToTask, removeTagFromTask };
