const path = require('node:path');
const express = require('express');

function createApp() {
  const app = express();
  const tasks = [
    { id: 1, title: '整理本周工作计划', priority: 'high' },
    { id: 2, title: '预约周末羽毛球场', priority: 'medium' },
    { id: 3, title: '给阳台的绿植浇水', priority: 'low' }
  ];
  let nextId = 4;

  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public')));

  app.get('/tasks', (req, res) => {
    res.json(tasks);
  });

  app.post('/tasks', (req, res) => {
    const { title, priority } = req.body || {};
    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: '请输入任务标题' });
    }
    if (!['low', 'medium', 'high'].includes(priority)) {
      return res.status(400).json({ error: '请选择有效的优先级' });
    }
    const task = { id: nextId++, title: title.trim(), priority };
    tasks.push(task);
    res.status(201).json(task);
  });

  app.delete('/tasks/:id', (req, res) => {
    const { id } = req.params;
    if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
      return res.status(400).json({ error: '任务 ID 无效' });
    }
    const index = tasks.findIndex(task => task.id === Number(id));
    if (index === -1) {
      return res.status(404).json({ error: '任务不存在' });
    }
    tasks.splice(index, 1);
    res.json({ deleted: true });
  });

  return app;
}

if (require.main === module) {
  createApp().listen(3000, () => console.log('Todo running at http://localhost:3000'));
}

module.exports = createApp;
