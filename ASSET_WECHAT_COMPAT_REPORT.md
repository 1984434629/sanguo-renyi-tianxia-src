# V12.8.0 原版素材微信小游戏兼容处理（更新至第二十三阶段）

## 资源结构
- 原版逻辑资源键：518 项（472 初始 ASSETS + 16 个 V10.7 特效帧 + 30 个 V11.6 首领护甲部件）。
- 资源类型：514 图片 + 4 个 WAV 音频。
- 唯一 runtimePath：501 个，所有路径均存在。
- 所有运行时图片/JPEG/WAV 副本均放在 `assets_png/`，由 `game-assets` 分包提供。
- 原始 SVG、WebP、JPEG、WAV 文件保留在 `assets/`，仅作为源素材备份，不参与小游戏上传包。

## 加载链路
1. `game.js` 调用 `bootOriginalGame()`。
2. `bootOriginalGame()` 先等待 `wx.loadSubpackage({name:"game-assets"})` 成功。
3. `createOriginalShellRuntime()` 预加载原版静态壳层图片。
4. 原版 `asset()` helper 通过 `window.__v128ResolveAsset()` 查询 `src/asset-manifest.js`，返回 `assets_png/...` 路径。
5. 原版脚本用 `Image` 和 `Audio` 兼容层加载图片及 WAV。

## 测试结果
- manifest 518 个逻辑键、501 个唯一 runtimePath，缺失路径 0。
- Node.js mock 微信环境：247 次图片加载请求、238 个唯一请求、空路径 0、缺失本地资源 0。
- 4 个 `InnerAudioContext` mock 对应 4 个本地 WAV 路径。
- 主城、设置页面点击、第一关战斗、HP 100/100、Canvas 合成和摇杆触摸测试通过。

## 分包与体积
- `game.json`：`subPackages` 配置 `game-assets`，根目录 `assets_png/`。
- `project.config.json`：`packOptions.ignore` 排除源素材备份、原始 HTML、未精简桥接源码和文档。
- 当前原始文件大小估算：资源分包约 9.33 MB；完整主包约 1.41 MB。最终上传大小以微信开发者工具构建报告为准。

## 限制
- 当前结果是 Node.js mock 环境测试，不是微信开发者工具/真机验收。
- 图片格式转换后的像素级效果、所有角色骨骼动画、技能特效、音效播放、各页面滚动/触摸仍需逐屏真机回归。
- CloudBase 后端、广告开关/流量主配置、管理员后台、玩家邮件和云存档尚未接入。
