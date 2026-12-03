const express = require('express');
const userService = require('../services/users');
const { authenticate } = require('../middleware/auth');

const usersRouter = express.Router();

usersRouter.get('/', (req, res, next) => {
  try {
    res.json(userService.listUsers());
  } catch (err) {
    next({ status: err.status || 500, message: err.message });
  }
});

usersRouter.post('/', async (req, res, next) => {
  try {
    const user = await userService.createUser(req.body);
    res.status(201).json(user);
  } catch (err) {
    next({ status: err.status || 500, message: err.message });
  }
});

usersRouter.get('/:id', (req, res, next) => {
  try {
    res.json(userService.getUserById(parseInt(req.params.id)));
  } catch (err) {
    next({ status: err.status || 500, message: err.message });
  }
});

usersRouter.put('/:id', (req, res, next) => {
  try {
    res.json(userService.updateUser(parseInt(req.params.id), req.body));
  } catch (err) {
    next({ status: err.status || 500, message: err.message });
  }
});

usersRouter.delete('/:id', authenticate, (req, res, next) => {
  try {
    res.json(userService.deleteUser(parseInt(req.params.id)));
  } catch (err) {
    next({ status: err.status || 500, message: err.message });
  }
});

module.exports = { usersRouter };
