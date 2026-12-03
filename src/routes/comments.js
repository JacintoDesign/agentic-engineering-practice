const express = require('express');
const commentService = require('../services/comments');

// Mounted at /tasks/:id/comments, so :id is the task id.
const commentsRouter = express.Router({ mergeParams: true });

commentsRouter.get('/', (req, res, next) => {
  try {
    res.json(commentService.listComments(parseInt(req.params.id)));
  } catch (err) {
    next({ status: err.status || 500, message: err.message });
  }
});

commentsRouter.post('/', (req, res, next) => {
  try {
    const comment = commentService.addComment(parseInt(req.params.id), req.body);
    res.status(201).json(comment);
  } catch (err) {
    next({ status: err.status || 500, message: err.message });
  }
});

module.exports = { commentsRouter };
