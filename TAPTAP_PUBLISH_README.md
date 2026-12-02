# 三国：仁义天下 V12.8.0 — TapTap 小游戏适配包

## 这是什么包
- 目标：TapTap MiniGame `game.zip`（不是 APK/AAB）。
- 保留原版 H5 游戏逻辑、静态 HTML/CSS、Canvas DOM 兼容层和 `assets_png` 美术资源。
- 平台层由微信 `wx.*` 改为 TapTap `tap.*`。
- 当前渲染路径沿用原版 Canvas 2D；没有把游戏重写成 Cocos Creator 场景，以免改变玩法和美术。

## 本轮本地验证
- 所有 TapTap 适配模块 Node.js 语法检查通过。
- Tap API mock 平台测试通过：画布尺寸/像素比、存储、触摸、前后台生命周期、InnerAudioContext。
- 原版启动 mock 测试通过：原版 `#field` Canvas 存在、247 张图片加载回调完成、4 个 InnerAudioContext 创建、`#march` 触摸后 homeDialog 隐藏且 HUD 可见、首帧 RAF 排队。
- 登录客户端 mock 测试通过：`tap.login()` code -> HTTPS auth endpoint -> 自定义 token 本地保存。
- 这些都是模拟 Tap API 的测试，不等于 TapTap 客户端真机验收。

## 如何导入/上传
1. 下载 `game.zip`。
2. TapTap 开发者中心创建/选择小游戏。
3. 在小游戏包管理中上传 `game.zip`。
4. 先做开发者测试和真机体验，再提交正式审核。

## 正式审核前必须完成 TapTap 登录
TapTap 登录需要服务端换码，不能把 MiniApp Secret 放到客户端：
1. 将 `cloudfunctions/taptapAuth` 部署到你的 CloudBase 环境。
2. 在云函数环境变量中设置：
   - `TAPTAP_MINIAPP_ID`
   - `TAPTAP_MINIAPP_SECRET`
3. 创建 CloudBase HTTPS HTTP 触发器。
4. 将 HTTPS 地址填入 `taptap.config.js` 的 `authEndpoint`，重新构建 `game.zip`。
5. 在 TapTap 开发者中心启用小游戏登录能力。
6. 建议在 CloudBase 创建 `taptap_sessions` 集合。云函数把 `session_key` 保存在服务端，只向客户端返回自定义 token。

不要把 `TAPTAP_MINIAPP_SECRET` 或 `session_key` 发给我，也不要写进 `taptap.config.js`。

## 还需要你提供/完成
- TapTap MiniApp ID（公开 ID）。
- CloudBase HTTP 触发器 URL。
- 在 CloudBase 控制台自行配置 MiniApp Secret 环境变量。
- TapTap 开发者中心资质、小游戏前置备案、真机测试和审核。

## 重要说明
- 原始 `SG_V103_Play.html` 和 `SG_V103_Play.runtime.js` 未改动游戏玩法逻辑。
- 当前包已是 TapTap MiniGame 目录结构，但未在 TapTap 官方开发工具/客户端完成真机验收；正式发布状态以 TapTap 开发者中心审核结果为准。
