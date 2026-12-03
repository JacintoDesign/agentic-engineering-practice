const projectQueries = require('../db/queries/projects');
const taskQueries = require('../db/queries/tasks');
const { httpError } = require('../utils/http-error');
const { isNonEmptyString } = require('../utils/validation');

function getProjectStats(projectId) {
  const stats = { total: 0, active: 0, completed: 0, archived: 0 };
  for (const row of taskQueries.countByStatusForProject(projectId)) {
    stats[row.status] = row.count;
    stats.total += row.count;
  }
  return stats;
}

function listProjects() {
  return projectQueries.findAll();
}

function createProject({ name, description, owner_id }) {
  if (!name || !isNonEmptyString(name)) throw httpError(400, 'name is required');

  const id = projectQueries.insert({
    name,
    description: description || null,
    owner_id: owner_id || null
  });
  return projectQueries.findById(id);
}

function getProjectById(id) {
  const project = projectQueries.findById(id);
  if (!project) throw httpError(404, 'Project not found');
  return { ...project, stats: getProjectStats(id) };
}

function updateProject(id, data) {
  const existing = projectQueries.findById(id);
  if (!existing) throw httpError(404, 'Project not found');

  projectQueries.update(id, {
    name: data.name !== undefined ? data.name : existing.name,
    description: data.description !== undefined ? data.description : existing.description,
    owner_id: data.owner_id !== undefined ? data.owner_id : existing.owner_id
  });
  return projectQueries.findById(id);
}

function deleteProject(id) {
  if (projectQueries.remove(id) === 0) throw httpError(404, 'Project not found');
  return { deleted: true };
}

module.exports = { listProjects, createProject, getProjectById, updateProject, deleteProject };
