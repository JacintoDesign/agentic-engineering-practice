const express = require('express');
const webhookService = require('../services/webhooks');

const webhooksRouter = express.Router();

webhooksRouter.post('/task-update', (req, res, next) => {
  try {
    res.json(webhookService.handleTaskUpdate(req.body));
  } catch (err) {
    next({ status: err.status || 500, message: err.message });
  }
});

module.exports = { webhooksRouter };
