const userQueries = require('../db/queries/users');
const { sendEmail } = require('./email');
const { httpError } = require('../utils/http-error');
const { validateEmail, isNonEmptyString } = require('../utils/validation');

function listUsers() {
  return userQueries.findAll();
}

function getUserById(id) {
  const user = userQueries.findById(id);
  if (!user) throw httpError(404, 'User not found');
  return user;
}

async function createUser({ name, email }) {
  if (!name || !isNonEmptyString(name)) throw httpError(400, 'name is required');
  if (!email || !isNonEmptyString(email)) throw httpError(400, 'email is required');
  if (!validateEmail(email)) throw httpError(400, 'Invalid email address');

  let id;
  try {
    id = userQueries.insert({ name, email });
  } catch (err) {
    if (err.message && err.message.includes('UNIQUE')) {
      throw httpError(409, 'email already exists');
    }
    throw err;
  }
  const user = userQueries.findById(id);

  await sendEmail({
    to: user.email,
    subject: 'Welcome to Taskr!',
    body: `Hi ${user.name}, your account is ready. Start managing your tasks at taskr.io.`
  });

  return user;
}

function updateUser(id, data) {
  const existing = userQueries.findById(id);
  if (!existing) throw httpError(404, 'User not found');

  const name = data.name !== undefined ? data.name : existing.name;
  const email = data.email !== undefined ? data.email : existing.email;
  userQueries.update(id, { name, email });
  return userQueries.findById(id);
}

function deleteUser(id) {
  if (userQueries.remove(id) === 0) throw httpError(404, 'User not found');
  return { deleted: true };
}

module.exports = { listUsers, getUserById, createUser, updateUser, deleteUser };
