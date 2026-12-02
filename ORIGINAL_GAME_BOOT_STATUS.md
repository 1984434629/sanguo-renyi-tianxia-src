# V12.8.0 原版业务脚本启动状态（第二十三阶段）

## 入口链路
- `game.js` -> `src/mini-game-bootstrap.js` -> `startOriginalGame()`
- 启动时先调用 `wx.loadSubpackage({ name: "game-assets" })`。
- 分包加载成功后，建立 Canvas DOM / browser bridge / asset loader，再启动原版业务脚本。
- `original/SG_V103_Play.runtime.js` 是启动包装模块；原始 asset-bridged 文件仍保留在工程中作为备份，但不上传。

## 原版脚本处理边界
- 输入：`original/SG_V103_Play.asset-bridged.js`（14,494,045 bytes）。
- 运行模块：`original/SG_V103_Play.runtime.js`（1,036,223 bytes）。
- 仅将内嵌 base64 图片/音频 payload 从 JS 字典外置到 `src/asset-manifest.js` 和 `assets_png/`；原始资源 key、`asset()` 入口、战斗/主城/数值/成长/招募等业务逻辑保留。
- `startOriginalGame()` 用 async 函数包装原 module script，以容纳原脚本中的顶层 await。
- 原始 HTML 和未精简 asset-bridged 脚本保留，但 `packOptions.ignore` 排除它们，避免把备份源码上传到小游戏包。

## 运行时兼容层本轮修复
- 静态 HTML Canvas 节点可创建实际小游戏 Canvas context，并同步 HTML width/height。
- Canvas DOM 绘制阶段将原版 `#field` Canvas 合成到主 Canvas。
- `requestAnimationFrame` 回调后刷新 DOM/Canvas 层；`wx-platform` 在安装桥接前捕获原生 RAF，避免递归。
- `wx.createOffscreenCanvas({type:"2d"})` 优先创建骨骼动画离屏 Canvas，失败时回退 `wx.createCanvas()`。
- 微信 touchstart/move/end/cancel 映射到 pointer 事件；支持事件属性处理器、Pointer Capture 和 pointerup 后 click 合成。
- 隐藏 DOM 子树不参与触摸命中，避免被隐藏弹窗中的按钮误触。
- CSS 布局补充 absolute/fixed/inset、自动高度、min/max/clamp、`:root`、简单 `:has()`、CSS 变量继承和 radial-gradient。

## 自动化 mock 测试
- 分包调用顺序：`loadSubpackage("game-assets")` 在静态图片加载前完成。
- 图片：247 次请求、238 个唯一请求、空路径 0、缺失文件 0。
- 音频：4 个 `InnerAudioContext`，路径为 `assets_png/audio/{slash,skill,level,hit}.wav`。
- 主城：原版首页菜单创建成功；设置按钮触摸点击能打开设置页。
- 战斗：点击原版“开始游戏”进入“桃园结义”，`#hud` 可见、`#overlay` 隐藏，HP 显示 `100/100`。
- 战斗触摸：摇杆 pointerdown 显示、pointermove 更新、pointerup 隐藏通过。
- 绘制：主 Canvas 收到游戏 Canvas 的 drawImage 合成调用；战斗首帧绘制调用通过。
- 所有结果来自 Node.js mock 微信环境，不是微信开发者工具或真机测试。

## 当前打包估算
- 主包源文件合计：1,483,408 bytes（约 1.41 MB）。
- `assets_png/` 分包：9,781,867 bytes（约 9.33 MB）。
- 合计：约 10.75 MB；以微信开发者工具构建/上传报告为最终准。

## 仍未完成
- 微信开发者工具编译、iOS/Android 真机和审核验收。
- 完整战斗长时间运行、角色骨骼动画视觉效果、技能特效、音频播放和触摸手感逐项回归。
- 全部主城/招募/装备/背包/武将/邮件/技能选择等页面逐屏比对。
- CloudBase 云函数、数据库、云存档、管理员后台、流量主广告开关和玩家邮件。
- 原版 DOM/CSS 子集仍可能存在布局、字体、滤镜、滚动、dialog 和复杂选择器差异。

**状态：原版业务脚本已在 Node.js mock 环境启动，微信真机发布仍未验收。**
