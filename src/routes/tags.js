const express = require('express');
const tagService = require('../services/tags');

const tagsRouter = express.Router();

tagsRouter.get('/', (req, res, next) => {
  try {
    res.json(tagService.listTags());
  } catch (err) {
    next({ status: err.status || 500, message: err.message });
  }
});

tagsRouter.post('/', (req, res, next) => {
  try {
    res.status(201).json(tagService.createTag(req.body));
  } catch (err) {
    next({ status: err.status || 500, message: err.message });
  }
});

// Mounted at /tasks/:id/tags, so :id is the task id.
const taskTagsRouter = express.Router({ mergeParams: true });

taskTagsRouter.post('/', (req, res, next) => {
  try {
    const link = tagService.addTagToTask(parseInt(req.params.id), req.body);
    res.status(201).json(link);
  } catch (err) {
    next({ status: err.status || 500, message: err.message });
  }
});

taskTagsRouter.delete('/:tagId', (req, res, next) => {
  try {
    const result = tagService.removeTagFromTask(
      parseInt(req.params.id),
      parseInt(req.params.tagId)
    );
    res.json(result);
  } catch (err) {
    next({ status: err.status || 500, message: err.message });
  }
});

module.exports = { tagsRouter, taskTagsRouter };
