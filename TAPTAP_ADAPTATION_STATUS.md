# TapTap MiniGame 适配状态（V12.8.0）

## 本轮完成
- 保留原版 `original/SG_V103_Play.runtime.js`、`original/static-shell.js`、Canvas DOM、CSS 和原版资产。
- 新增 `src/tap-platform.js`：将画布、图片、触摸、生命周期、存储、振动、RAF 和 WebAudio 映射到 TapTap `tap.*` API。
- 新增 `src/tap-bootstrap.js`：不再调用 `wx.loadSubpackage`，直接加载包内原版资源并启动原版业务模块。
- 更新 `src/browser-bridge.js`：短音效优先使用 `tap.createInnerAudioContext({useWebAudioImplement:true})`，战斗合成音使用 `tap.createWebAudioContext()`；window/document 由现有 Canvas DOM 兼容层提供。
- `game.js`、`game.json`、`project.config.json` 已改为 TapTap MiniGame 入口和配置。
- 新增 TapTap 登录客户端适配和 CloudBase 服务端换码模板；session_key 不下发客户端。

## 构建策略
- 输出目标为 TapTap MiniGame `game.zip`，不是 APK/AAB。
- 原版是 HTML/CSS + Canvas2D 游戏，不是 Cocos Creator 工程；本轮使用 TapTap 原生 Canvas2D API + DOM 兼容层，不强行重做为 Cocos 场景，避免改变玩法和美术。
- 所有资源直接打包在 `assets_png/`，不依赖微信 `loadSubpackage`。
- Tap API mock 启动测试完成：原版 247 次图片加载、4 个原生 InnerAudioContext、`#march` 触摸点击后 `homeDialog` 隐藏、战斗 HUD 显示、首帧 RAF 已排队；音效未走网络请求。
- 原版玩法逻辑和资源文件保留，不以演示游戏替代。

## 发布前仍需配置
1. TapTap 小游戏 MiniApp ID。
2. CloudBase HTTP 触发器 URL，填入 `taptap.config.js` 的 `authEndpoint`。
3. CloudBase 云函数环境变量 `TAPTAP_MINIAPP_ID` 与 `TAPTAP_MINIAPP_SECRET`。
4. TapTap 开发者中心启用 TapTap 登录，并完成小游戏资质/前置备案。
5. TapTap 真机体验和审核验收。

## 验证边界
- Node.js 语法检查、Tap API mock 适配测试和 ZIP 结构/资源路径完整性测试可在本地执行。
- 当前环境不能运行 TapTap 客户端/官方开发者工具；未宣称真机验收通过。
