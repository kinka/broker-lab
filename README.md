# Broker Lab · 券商业务实验室

[打开交互教材](https://kinka.github.io/broker-lab/) · [玩 3D 值班游戏](https://kinka.github.io/broker-lab/#game) · [查看业务地图](https://kinka.github.io/broker-lab/#map)

一笔买单显示「已报」，为什么不能告诉客户交易成功？公司账面有收入，为什么可能付不出今天的款？这是一套给券商 IT 从业者和金融业务初学者的中文交互教材，从状态、流水和对账理解证券业务。

[![《今晚能平吗？》3D 值班场景](preview.jpg)](https://kinka.github.io/broker-lab/#game)

## 从哪里开始

- **[今晚能平吗？](https://kinka.github.io/broker-lab/#game)** 在虚构的澄川证券协调五个交易日。每天三个行动点，安排放款、承销、资金调度和业务排障。结算后可以只改一个决定，比较同一市场条件下的结果。支持四阶训练、自由剧本和清单模式。
- **[零售客户旅程](https://kinka.github.io/broker-lab/#retail/1)** 跟着一位客户从获客、开户、入金走到退出，核对资金、持仓、手续费和在途款项。
- **[业务地图](https://kinka.github.io/broker-lab/#map)** 从财报、业务条线、岗位、客户、产品、IT 系统、资金流和 AI 场景八个视角查阅 40 课。
- **[推演实验](https://kinka.github.io/broker-lab/#lab/order)** 调整 A 股限价买入、融资买入、场外基金申赎、IPO 募资的假设参数，逐步核对账本。另有[情景练习](https://kinka.github.io/broker-lab/#quiz)和[术语表](https://kinka.github.io/broker-lab/#terms)。

## 本地运行

原生 HTML、CSS、JavaScript，无需构建或配置 API Key。在项目根目录运行：

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

然后打开 <http://127.0.0.1:8000/>。

也可直接打开 `index.html`。页面和游戏资源随仓库提供，WebGL 2 不可用时自动回退清单。进度仅保存在当前浏览器的本地存储中，不会在本地文件、HTTP 地址和 GitHub Pages 之间自动同步。

## 材料与边界

主营分类和分部收支取自广发证券公开披露的 [2025 年年度报告](https://static.cninfo.com.cn/finalpage/2026-03-31/1225060422.PDF)和 [2026 年半年度报告](https://static.cninfo.com.cn/finalpage/2026-08-29/1225532942.PDF)。网页通过链接打开报告，仓库不分发 PDF。直接用 `file://` 离线查阅页码时，需将这两份原文分别保存为 `research/2025.pdf` 和 `research/2026H1.pdf`。

这是独立制作的非官方教学项目，与案例机构没有隶属或背书关系。游戏公司、人物、阈值和流程为教学简化；AI 场景是讨论方案，不代表实际部署。无真实账户或交易，不构成投资建议。

## 测试与部署

```sh
node qa/game.cjs --rules
# 浏览器回归需要本机 Chrome 与 Playwright
npm install --no-save --no-package-lock playwright@1.52.0
node qa/office.cjs
node qa/game.cjs
node qa/ladder.cjs
node qa/routes.cjs
node qa/study.cjs
node qa/retail.cjs
node qa/labs.cjs
```

GitHub Pages 从 `main` 分支根目录发布。刷新及深链接使用 URL 片段，无需服务端路由。离线渲染使用 [Three.js r170](https://github.com/mrdoob/three.js/tree/r170)，见 [MIT 许可](vendor/three-LICENSE.txt)。
