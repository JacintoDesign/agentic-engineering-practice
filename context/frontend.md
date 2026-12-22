# Todo 前端

运行 `node server.js`，打开 http://localhost:3000 。[独立入口](../server.js) 托管 [HTML](../public/index.html)、[CSS](../public/style.css) 和[原生 JavaScript](../public/todo.js)，无需构建。

页面加载时 GET /tasks，提交时 POST /tasks，删除时 DELETE /tasks/:id。写入成功后更新列表和计数。用 textContent 渲染用户输入。验证时检查刷新回读、空列表、请求失败提示和手机布局。
