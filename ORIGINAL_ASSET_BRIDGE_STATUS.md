# V12.8.0 原版资源桥接与微信本地加载（第二十二阶段）

## 本轮源码依据
- 原始文件：`original/SG_V103_Play.html`
- 已生成的资源桥接模块：`original/SG_V103_Play.asset-bridged.js`
- 原版 module script 的 `const ASSETS` 初始字典有 472 项。
- 原版脚本随后 `Object.assign(ASSETS, ...)` 增加 16 个 `v107/fx/*.webp` 帧资源。
- 原版脚本另有 30 个 `ASSETS["boss-v116/..."] = data:image/svg+xml;base64,...` 的独立首领护甲部件。
- 三组 key 合并后为 518 项；与资源 manifest 完全一致。

## 本轮修改
1. 从原版脚本提取 30 个 `boss-v116` 内嵌 SVG，保存到 `assets/boss-v116/`，原始 SVG 字节保留。
2. 30 个 SVG 转换为 4 倍 viewBox 尺寸 PNG，保存到 `assets_png/boss-v116/`。
3. 更新 `asset-manifest.json`、`src/asset-manifest.js`、`src/asset-paths.js`，总计 518 个资源键。
4. 恢复并保留既有资源别名映射，例如 `characters/liu_bei_azure.svg` 映射到原有 `home/sd-liu_bei_azure.png`，不因缺少同名文件而错误生成路径。
5. `original/SG_V103_Play.asset-bridged.js` 中 `asset()` helper 调用 `window.__v128ResolveAsset(path, ASSETS[path])`；与原始 module script 对比，唯一差异是这一处 helper 替换，其他业务源码保持逐字一致。
6. `src/browser-bridge.js` 增加 `Audio` 兼容类：使用 `wx.createInnerAudioContext()`，支持 src、volume、loop、play Promise、pause、cloneNode 和基础事件；如微信环境提供 `createWebAudioContext()`，则将其桥接为 `AudioContext`。
7. `src/original-shell-runtime.js` 已使用 asset loader 预加载静态壳层的本地图片，并通过 `resolveImage()` 交给 Canvas DOM 绘制。

## 资源清单与路径校验
- manifest：518 项。
- 图片：514 项（SVG 转 PNG、原有 WebP/JPG、30 个新增 boss-v116 部件）。
- 音频：4 项 WAV。
- 518 个逻辑资源键均有 runtimePath，所有 runtimePath 均能在工程目录找到对应文件。
- 静态壳层 6 个 `<img>` 节点对应 5 个唯一 PNG，测试全部加载成功。

## 自动化测试
- 原始 module script 与 asset-bridged 版本逐字比较：仅 `asset()` helper 一处变化。
- 原版资源 key 集合 472 + 16 + 30 = 518，与 manifest 完全一致，无缺项、无多余项。
- asset loader 测试：514 image / 4 audio 分类正确；抽样加载原版 SVG、别名人物、WebP 特效、boss-v116 护甲部件及静态壳层图片成功。
- Canvas DOM 静态壳层测试：6 个 img 节点，5 个唯一图片加载成功，绘制调用命中图片 2 次。
- Audio wrapper 测试：InnerAudioContext 创建、cloneNode、volume、play Promise 和可用时的 WebAudio 工厂桥接通过 mock 测试。

## 尚未完成 / 发布阻断
- `game.js` 仍是迁移诊断入口；原版 14,477,903 字符 module script 尚未在微信小游戏中执行。
- 目前 Canvas DOM 对原版 CSS/DOM 只是有限兼容，不能据此认定主城、战斗、招募、背包等流程已经运行。
- WebAudio 音效合成、完整音频生命周期、触摸命中与滚动、完整 HTMLDialogElement 行为仍需继续迁移和真机验证。
- 本轮未接入 CloudBase 云存档、管理员后台、广告配置或邮件系统。
- 所有测试均为本地 Node.js/mock 测试；没有微信开发者工具或真机验收记录。当前 ZIP 仍为开发原型，不可提交审核或发布。


## 第二十三阶段补充：业务启动与分包落地
- 原版 `asset-bridged` 业务脚本被包装为 `startOriginalGame()`；原版业务函数/状态机保留，嵌入式 base64 素材值改由 518 项本地 manifest 解析。
- `original/SG_V103_Play.runtime.js` 大小 1,036,223 bytes；原 asset-bridged 脚本 14,494,045 bytes。压缩差异来自素材 payload 外置，不是玩法逻辑删减。
- JPEG/WAV 运行副本也放到 `assets_png/`，因此运行时所有图片和 WAV 都从 `game-assets` 分包加载；原始 `assets/` 目录继续保留但通过 `packOptions.ignore` 排除上传。
- `game.js` 现调用 `bootOriginalGame()`；bootstrap 等待 `wx.loadSubpackage({name:"game-assets"})` 成功后才加载静态壳层和原版游戏模块。
- Node.js mock 微信测试已启动原版主城与第一关战斗，HP 显示 100/100，触摸摇杆事件通过；不等同微信真机测试。

## 当前限制
- 不能据 Node.js mock 结果声称微信开发者工具或真机已运行通过。
- CloudBase、广告流量主配置、管理员后台、云存档和邮件系统仍未接入。
- 原版 CSS/DOM 兼容层仍是子集，所有页面和战斗交互仍需在微信开发者工具/真机逐项回归。
