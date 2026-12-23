const form = document.querySelector('form');
const submit = form.querySelector('button');
const list = document.querySelector('ul');
const message = document.querySelector('[role=alert]');
const statusText = document.querySelector('#status');

const filters = document.querySelectorAll('.filters button');
let priority = 'all';

function updateList() {
  let count = 0;
  for (const row of list.children) {
    row.hidden = priority !== 'all' && row.dataset.priority !== priority;
    if (!row.hidden) count++;
  }
  list.hidden = count === 0;
  document.querySelector('#count').textContent = count;
  statusText.textContent = count ? '' : '该优先级下暂无任务。';
  if (!list.childElementCount) statusText.textContent = '暂无任务，添加第一项吧。';
}

for (const button of filters) {
  button.addEventListener('click', () => {
    priority = button.value;
    for (const option of filters) {
      option.setAttribute('aria-pressed', String(option === button));
    }
    if (list.childElementCount) updateList();
  });
}

async function requestTasks(path = '', options = {}) {
  message.textContent = '';
  const response = await fetch('/tasks' + path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

function addRow(task) {
  const row = document.querySelector('template').content.firstElementChild.cloneNode(true);
  row.dataset.priority = task.priority;
  row.querySelector('span').textContent = task.title;
  const badge = row.querySelector('small');
  badge.className = task.priority;
  badge.textContent = task.priority;
  const remove = row.querySelector('button');
  remove.setAttribute('aria-label', '删除 ' + task.title);
  remove.addEventListener('click', async () => {
    remove.disabled = true;
    try {
      await requestTasks('/' + task.id, { method: 'DELETE' });
      row.remove();
      updateList();
    } catch (error) {
      message.textContent = '删除失败，请刷新后重试。';
      remove.disabled = false;
    }
  });
  list.append(row);
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  submit.disabled = true;
  try {
    const task = await requestTasks('', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form)))
    });
    addRow(task);
    updateList();
    form.reset();
    form.elements.title.focus();
  } catch (error) {
    message.textContent = '添加失败，请检查输入和网络后重试。';
  } finally {
    submit.disabled = false;
  }
});

async function loadTasks() {
  try {
    const tasks = await requestTasks();
    tasks.forEach(addRow);
    updateList();
    submit.disabled = false;
  } catch (error) {
    statusText.textContent = '';
    message.textContent = '加载失败，请刷新页面重试。';
  }
}

loadTasks();
