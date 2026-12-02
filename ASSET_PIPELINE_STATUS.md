# V12.8.0 微信小游戏迁移：原版图片资源加载链路（第二十二阶段）

## 本轮以原版文件为依据
- 原始 HTML：`original/SG_V103_Play.html`
- 页面标题实际为：`三国 · 仁义天下 V12.8.0`
- 原版 module script：14,477,905 字符。
- 原版资源映射包含 472 个初始 ASSETS 项；原脚本后续另加入 30 个 `boss-v116/` SVG 部件和 16 个 V107 WebP 特效帧。
- 当前资源清单 `asset-manifest.json` 共 518 个逻辑键：491 SVG、16 WebP、7 JPEG、4 WAV。
- 原始资源文件 SHA-256 与清单逐项核对，0 项不匹配。

## 新增与修改
1. `src/asset-manifest.js`
   - 从资源清单生成可直接 import 的 JS 模块。
   - 保留原版逻辑键，并为每项增加微信运行时文件路径。
2. `src/asset-loader.js`
   - 支持原版逻辑资源键到本地文件路径的映射。
   - SVG / WebP 使用 PNG 兼容副本；JPEG / WAV 保留原文件。
   - 支持加载缓存、并发预加载、进度回调、按需加载、失败重试。
3. `assets_png/v107/fx/`
   - 新增 16 张 WebP 特效帧的 PNG 副本；原 WebP 不删除。
4. `assets_png/inline/`
   - 从原始静态 body 提取 5 个不同的内嵌 SVG data URI，转换为 PNG。
5. `original/static-shell.js`
   - 从原版 HTML 提取原始 CSS 和 module script 之前的静态 body。
   - 仅将静态页面中的内嵌 SVG data URI 改为对应 PNG 路径；原始 HTML 保持不变。
6. `original/SG_V103_Play.asset-bridged.js`
   - 原版 14,477,905 字符 module script 的单点桥接副本。
   - 只修改 `const asset=path=>ASSETS[path];` 这一处，让资源路径经过 `window.__v128ResolveAsset()`；其余业务代码保持原样。
7. `src/browser-bridge.js` / `src/original-shell-runtime.js`
   - 向原版 window 暴露资源路径解析器。
   - 静态 DOM 图片预加载；动态 DOM 图片缺失时按需加载，完成后重新绘制。
8. `src/canvas-dom.js`
   - 修正 flex 反向排列时子节点尺寸索引错误。
   - 每次 render 前清空 Canvas，避免动态 UI 重绘残影。

## 验证
- 518 个逻辑资源中，514 个图片资源、4 个 WAV 音频资源。
- 514 个图片逻辑键对应的运行时文件路径全部存在。
- 514 个图片逻辑键经缓存加载测试全部成功；实际创建 497 个图片对象，重复映射资源复用缓存。
- 静态 shell 测试：原版 `#app` 存在，6 个静态图片节点，其中 5 个唯一图片源；5 个静态图片源预加载成功。
- 动态 DOM 图片按需加载成功，加载完成后触发重新绘制。
- 原版资源 helper 单点替换测试通过。
- Node.js Canvas DOM 静态 shell smoke test、全量图片资源 smoke test 通过。

## 未完成 / 发布阻断
- `game.js` 仍然是迁移诊断入口，本轮没有将原版业务 module script 启动起来。
- `SG_V103_Play.asset-bridged.js` 是单点资源桥接副本，不代表 14.48M 字符原版业务代码已经在微信小游戏执行。
- 原版 `Audio` / `AudioContext`、完整 document/window 行为、网络与 CloudBase API、战斗触摸交互仍未全部接通。
- Node.js 测试使用模拟 Image / Canvas；未在微信开发者工具和真机验证。
- 本包仍是开发迁移原型，不能作为可发布包提交审核。
