# 弈境 · 中国象棋

一款无需构建、打开即玩的网页版中国象棋。采用原生 HTML、CSS 和 JavaScript 实现，可直接部署到 GitHub Pages。

## 功能

- 完整中国象棋走子规则
- 马腿、象眼、炮架、过河兵与将帅照面判断
- 将军、将死、困毙判定
- 本地双人对弈
- 红方玩家对战电脑的人机模式
- 棋谱记录、悔棋、翻转棋盘、重新开局
- 桌面与移动端自适应布局
- 无需任何第三方运行时依赖

## 本地运行

需要 Node.js 18 或更高版本。

```bash
npm start
```

然后访问 `http://127.0.0.1:4173`。

如果只想直接打开页面，也可以在项目目录中启动任意静态文件服务器。

## 测试

```bash
npm test
```

测试覆盖初始局面、马腿、象眼、炮架、过河兵、将帅照面、送将限制、记谱和 AI 合法性。

## 部署到 GitHub Pages

1. 将仓库默认分支设置为 `main`。
2. 打开仓库的 `Settings > Pages`。
3. 在 `Build and deployment` 中选择 `Deploy from a branch`。
4. 分支选择 `main`，目录选择 `/ (root)`。
5. 保存后等待 GitHub Pages 生成访问地址。

项目入口为根目录的 `index.html`，无需打包或构建。

## 项目结构

```text
.
├── index.html
├── styles.css
├── favicon.svg
├── js
│   ├── app.js
│   ├── ai.js
│   └── xiangqi.js
├── tests
│   └── xiangqi.test.js
└── tools
    └── serve.js
```
