const express = require('express');
const taskService = require('../services/tasks');

const tasksRouter = express.Router();

tasksRouter.get('/', (req, res, next) => {
  try {
    res.json(taskService.listTasks(req.query));
  } catch (err) {
    next({ status: err.status || 500, message: err.message });
  }
});

tasksRouter.post('/', (req, res, next) => {
  try {
    res.status(201).json(taskService.createTask(req.body));
  } catch (err) {
    next({ status: err.status || 500, message: err.message });
  }
});

tasksRouter.get('/:id', (req, res, next) => {
  try {
    res.json(taskService.getTaskById(parseInt(req.params.id)));
  } catch (err) {
    next({ status: err.status || 500, message: err.message });
  }
});

tasksRouter.put('/:id', (req, res, next) => {
  try {
    res.json(taskService.updateTask(parseInt(req.params.id), req.body));
  } catch (err) {
    next({ status: err.status || 500, message: err.message });
  }
});

tasksRouter.delete('/:id', (req, res, next) => {
  try {
    res.json(taskService.deleteTask(parseInt(req.params.id)));
  } catch (err) {
    next({ status: err.status || 500, message: err.message });
  }
});

module.exports = { tasksRouter };
