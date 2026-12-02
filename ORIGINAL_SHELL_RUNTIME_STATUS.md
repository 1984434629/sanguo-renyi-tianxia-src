# V12.8.0 原版静态 DOM Shell 与浏览器全局桥接（本轮）

## 原版文件实际检查
- 原始文件：`original/SG_V103_Play.html`
- 原版内嵌 module script：14,477,903 字符；本轮没有执行、删改或重写该业务脚本。
- `<style>`：1 组，共 233,670 字符。
- `<body>` 在 module script 之前的静态标记：10,512 字符。
- 静态入口包含 `#app`、`#panel`、`#overlay`、`#stick`，以及 6 张 img、9 个 button。
- `#gameCanvas`、`#homeDialog` 是业务脚本运行时创建的，不属于初始静态标记。

## 本轮新增
1. `src/canvas-dom.js`
   - `createCanvasDOM()` 新增 `htmlText` 参数。
   - 自动提取 HTML 的 `<style>` 并加入 CSS cascade / motion engine。
   - 提取 `<body>` 中 module script 之前的静态 HTML，建立初始 DOM 树。
   - 增加 `document.documentElement`、`readyState`、`hidden`、`visibilityState`、`defaultView`、`getElementsByClassName()`、`getElementsByTagName()` 与 document 事件接口。
   - 增加 `showModal/show/close/focus/scrollIntoView` 的基础 DOM 行为。
   - 增加有限的 MutationObserver 属性/子节点变化通知。
2. `src/browser-bridge.js`
   - 提供 `window/document/location/navigator/history/matchMedia/performance/requestAnimationFrame/localStorage/MutationObserver/Image` 的基础全局桥接。
   - 微信 onHide/onShow 映射到 `document.hidden` 与 `visibilitychange`。
   - `install()` 返回可恢复原全局属性描述符的卸载函数。
   - `location.protocol` 使用 `file:`，使原版现有云端 HTTP API 按其离线保护分支退出；没有伪造云端接口已接通。
3. `src/original-shell-runtime.js`
   - 提供原版静态 DOM shell 的初始化封装。

## 验证
- 使用原版 HTML 文件直接创建 Canvas DOM，`#app` 可找到且 `isConnected=true`。
- 静态树成功读取 6 张图片、9 个按钮。
- CSS 样式表自动提取 1 组。
- onHide/onShow 触发 2 次 visibilitychange。
- MutationObserver 对 hidden 属性变化收到 2 次通知。
- 8 个运行时模块 Node.js 语法检查通过。

## 明确未完成 / 发布阻断
- `game.js` 仍然是迁移诊断入口；本轮没有把原版 14.48M 字符业务 module script 执行起来。
- Canvas DOM 不是完整浏览器 DOM；真实 CSS layout、dialog 行为、音频、WebAudio、网络 API、触摸坐标变换等仍需逐项验证。
- `location.protocol=file:` 会阻止原版当前 `/api/*` 云端存档请求；CloudBase 云函数/数据库/广告/邮件尚未在此轮接通。
- 图片 data URI / ASSETS 映射和实际渲染仍需资源加载器接线。
- 未完成微信开发者工具、真机和审核验收；此包为开发原型，不能提交发布。


## 第二十二阶段补充：静态壳层图片预加载
- `original/static-shell.js` 的 6 个图片节点映射到 5 个唯一 `assets_png/inline/*.png` 文件。
- `createOriginalShellRuntime()` 通过 asset loader 并发预加载，完成后调用 Canvas DOM render。
- 本地 mock Canvas 测试中 5 个唯一图片全部加载成功，2 次 drawImage 调用成功；这不是微信真机验收。


## 第二十三阶段补充：原版业务脚本已接入启动链路
- 旧章节中“game.js 仍是诊断页”的描述属于第二十二阶段历史状态；当前 `game.js` 已改为调用 `bootOriginalGame()`。
- 静态 HTML 中的 `#field` Canvas 节点现在会创建对应小游戏 Canvas context，并按 HTML width/height 初始化；Canvas DOM 每帧将游戏 Canvas 合成到主 Canvas。
- `requestAnimationFrame` 桥接每帧执行原版 callback 后重绘 DOM；平台层在安装全局桥接前捕获原生 RAF，避免递归调用。
- 微信触摸事件已映射为 pointerdown/move/up/cancel；隐藏 DOM 子树不参与命中测试，并合成 click 事件。
- 布局/CSS 补充 `inset`/absolute/fixed、自动高度、min/max/clamp、`:root`、简单 `:has()`、CSS 自定义变量继承和 radial-gradient。
- Node.js mock 微信测试：原版主城/设置页可生成；开始游戏后 `#hud` 可见、`#overlay` 隐藏、`#stageName` 为“桃园结义”、HP 为 100/100；摇杆触摸显示/移动/收起通过。
- 尚未完成：真实微信 Canvas/WebAudio 差异、所有 CSS 选择器与布局语义、全部页面和战斗交互真机回归；CloudBase/广告/邮件后端未接入。
