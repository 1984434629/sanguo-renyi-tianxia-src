# 《三国：仁义天下》V12.8.0 微信小游戏原版启动工程

## 当前进度：第二十三阶段（原版业务脚本启动）

本阶段已从“迁移诊断页”切换为原版 V12.8.0 业务脚本启动入口：

- `game.js` 现在调用 `bootOriginalGame()`，不再绘制迁移诊断页。
- `original/SG_V103_Play.runtime.js` 是由原版资源桥接脚本生成的启动包装模块。原版业务逻辑保留；仅将内嵌 base64 素材数据外置到资源 manifest，原始 `ASSETS` 键和 `asset()` 解析入口保留。
- 原版 HTML 和未精简的 asset-bridged 源码仍在工程中作为备份，但由 `project.config.json` 的 `packOptions.ignore` 排除，不进入上传包。
- 微信小游戏启动时先通过 `wx.loadSubpackage()` 加载 `game-assets`，再预加载原版图片、音频并执行原版模块。
- `assets_png/` 作为 `game-assets` 分包根目录；518 个逻辑资源键映射到 501 个唯一 runtimePath，全部存在。

## 第二十三阶段本地模拟测试结果

- 原版静态主界面和动态主城菜单成功创建。
- 触发原版“开始游戏”按钮后，第一关“桃园结义”进入战斗。
- 战斗 HUD 显示，主角初始生命为 `100/100`。
- 原版战斗 Canvas 成功合成到小游戏主 Canvas；首帧绘制和骨骼角色绘制调用通过。
- 图片加载请求 247 次、238 个唯一请求，未发现缺失本地资源。
- 创建 4 个 `InnerAudioContext`，音频路径均指向 `assets_png/audio/*.wav`。
- 原版设置入口点击、战斗开始按钮点击、战斗摇杆触摸开始/移动/结束测试通过。
- Canvas DOM 新增静态 Canvas context、Canvas 合成、触摸到 Pointer 事件、点击合成、绝对定位/inset、CSS `min/max/clamp`、`:root`、简单 `:has()`、CSS 变量继承和 radial-gradient 支持。

## 分包体积估算

根据当前工程文件大小和 `packOptions.ignore` 规则估算（不是微信开发者工具最终上传报告）：

- 主包：约 1.41 MB。
- `game-assets` 分包：约 9.33 MB。
- 主包与资源分包合计：约 10.75 MB。

微信小游戏分包的主包/总包限制需以微信平台当前规则和开发者工具实际构建报告为准；当前源文件估算低于常见 4 MB 主包、20 MB 总包限制。参考腾讯云小游戏分包说明：[分包加载与大小限制](https://intl.cloud.tencent.com/zh/document/product/1219/68072)。

## 重要：仍然不是可直接发布的正式版本

以上测试均为 Node.js 模拟微信环境，不等于微信开发者工具编译、微信真机或审核验收。以下工作仍未完成：

1. 微信开发者工具和真实 iOS/Android 设备全流程回归。
2. 所有战斗技能、首领、技能选择、装备、招募、背包、邮件等页面逐屏比对。
3. Canvas DOM 对完整浏览器 CSS/DOM 的剩余兼容差异修正。
4. CloudBase 云函数、数据库、云存档、管理员后台、广告开关/流量主配置和玩家邮件系统。
5. 正式包上传、体验版和审核流程。

**不要把本包当作已通过微信真机验收的正式发布包。** 原版玩法、美术和数值以用户提供的 V12.8.0 源码为准；后续修改不得擅自换皮或重做游戏。

## 导入与测试

1. 解压 ZIP。
2. 在微信开发者工具选择“小游戏”项目，导入工程根目录。
3. 检查 `project.config.json` 中 AppID 为 `wxf0fca60c95031408`。
4. 检查 `game.json` 中 `subPackages` 包含 `game-assets`，并允许 `wx.loadSubpackage()` 加载。
5. 编译后预期进入原版主城；点击原版开始游戏入口，应进入“桃园结义”战斗。
6. 本地模拟测试已验证初始 HP `100/100`；微信真机仍需复测。

## 配置

- 小游戏 AppID：`wxf0fca60c95031408`（用户提供）。
- CloudBase 环境 ID：`cloud1-d1g9whoqk89bf437a`（用户提供，尚未在本阶段接入）。
- 当前入口：`game.js`。
- 资源分包：`game-assets`，根目录 `assets_png/`。

## 第二轮：原版 UI 结构清点
- 新增 `UI_MIGRATION_CATALOG.md`：列出原版静态节点、动态 DOM 构造函数、CSS class 和移植顺序。
- 目前仍未实现完整 DOM->Canvas UI 映射，因此仍不是可发布版本。


## 第三轮：小游戏素材兼容准备
- 461 个 SVG 全部成功转换为 PNG，原始 SVG 保留。
- 新增 asset loader、路径映射和 InnerAudioContext 音频桥接。
- 原版业务脚本尚未切换到 loader，音效映射未完成；这仍不是可发布版本。


## 第四轮：Canvas DOM 兼容层原型
- 新增 `src/canvas-dom.js`，覆盖基础节点树、查询、事件、部分样式/布局和 Canvas 绘制。
- Node.js smoke test 通过（节点查询、classList、绘制、触摸命中）。
- 尚未支持完整 CSS/HTML 语义，且未接入原版完整主模块；不能发布。


## 第五轮：Canvas DOM 兼容层扩展
- 对照原版 CSS/DOM 调用补充 cssText、setProperty、closest、isConnected、动态 canvas getContext 和 pointer 事件映射。
- Node.js smoke test 通过；完整 CSS 和原版主模块接入仍未完成。


## 第六轮：CSS 级联引擎原型
- 新增 `src/css-cascade.js`，支持基础选择器、组合器、specificity、source order、!important 和 inline style 优先级。
- Node.js 样式级联 smoke test 通过。
- 尚未接入 Canvas DOM 的布局/绘制管线；完整 CSS 仍需继续实现。


## 第七轮：CSS 与 Canvas DOM 接线
- Canvas DOM 现可注入 CSS、读取计算样式并在布局/绘制中使用。
- 原版 233,670 字符 CSS 已提取为 `src/original-styles.css`，解析器识别 2,401 条普通规则。
- 集成 smoke test 通过；完整 CSS 语义与原版页面逐屏还原仍未完成。


## 第八轮：Canvas 布局与绘制扩展
- 新增基础 Flex row/column、justify/align、gap/padding/margin。
- 新增文字排版、透明度、圆角和图片 contain/cover 绘制。
- Node.js 布局/绘制/触摸 smoke test 通过。
- 原版业务主模块尚未接入小游戏入口，当前仍非发布版。


## 第九轮：滚动、裁剪与指针捕获
- 新增 overflow 裁剪、scrollTop/scrollLeft 基础位移、内容尺寸统计和 Pointer Capture。
- 对照原版源码确认 setPointerCapture 1 处；原版模块未使用 scrollTop/scrollTo。
- Node.js scroll/clip/pointer capture smoke test 通过。
- 完整原版业务接入和微信真机验收仍未完成。


## 第十轮：CSS 渐变背景绘制
- Canvas DOM 绘制器新增 linear-gradient 背景支持，覆盖角度/方向和多颜色 stop。
- 与圆角裁剪组合绘制的 Node.js smoke test 通过。
- radial/conic、calc/grid/aspect-ratio 和原版主模块接入仍待完成；当前非发布版。


## 第十一轮：Canvas Grid 布局扩展
- 对照原版 CSS（display:grid 156 处、grid-template-columns 100 处）新增基础 Grid 行列布局、repeat/fr/px/%、gap 与基础 span。
- 3×2 Grid Node.js smoke test 通过。
- 完整 Grid 自动放置、calc/aspect-ratio/transform 与原版业务入口接线仍待完成。


## 第十二轮：calc() 与 aspect-ratio
- 对照原版 CSS 19 处 calc、15 处 aspect-ratio 增加基础长度算术与比例推导。
- 支持 px/%/vw/vh/dvh/rem/em、括号与四则运算。
- Node.js calc/比例 smoke test 通过；var()/复杂函数、transform 和原版业务接入仍待完成。


## 第十三轮：CSS Transform 绘制适配
- 对照原版 86 处 transform 增加 translate/rotate/scale 与 transform-origin 的 Canvas 绘制变换。
- rotateX/rotateY 提供二维近似；含 var()/calc() 的表达式暂跳过。
- Node.js transform smoke test 通过；变换后命中测试和完整动画时间轴待做。


## 第十四轮：CSS Motion 动画兼容层
- 新增 `src/css-motion.js`，解析原版 CSS 的 32 组 keyframes。
- Canvas DOM 集成 `render(timestamp)` / `advanceMotion(timestamp)` 逐帧采样；支持基础 animation 与 transition 插值。
- Node.js pulse、transition、infinite loop smoke tests 通过；三个模块语法检查通过。
- 目前 game.js 仍是迁移诊断页，原版完整业务模块与动画宿主循环尚未接入；仍为非发布原型。


## 第十五轮：Transform 关键帧与生命周期帧时钟
- transform keyframe 支持同函数序列数字参数插值。
- 新增 `src/motion-clock.js`，适配微信 onHide/onShow 停止与恢复帧循环。
- `game.js` 诊断入口改用 motion clock；仍是诊断页，不是原版游戏。
- transform animation 与 motion clock 的 Node.js smoke tests 通过；尚未完成原版业务入口接入及微信真机验证。


## 第十六轮：DOM 选择器兼容性
- 对照原版 module script 中 182 处 querySelector/querySelectorAll 字符串调用，增强 DOM 查询匹配。
- 支持后代/子元素、逗号组、属性选择器、:not(simple)、:open/:checked/:disabled 和首末子元素伪类。
- Node.js DOM selector smoke test 通过；原版业务脚本尚未接入，仍非发布版。


## 第十七轮：DOM 事件与微信 localStorage 适配
- 新增 Web Storage 兼容层并映射微信同步存储，保留原版 `rytx-*` 存档 key。
- DOM 事件新增捕获/冒泡、once/passive/AbortSignal 等基础支持。
- Node.js 事件、存储和触摸单次触发测试通过；原版完整 module script 仍未注入运行环境，当前仍为非发布原型。


## 第十八轮：原版静态 DOM Shell 与浏览器全局桥接
- 直接从原版 `SG_V103_Play.html` 提取 10,512 字符静态 body 标记和 233,670 字符 CSS；自动建立初始 Canvas DOM。
- 新增 `browser-bridge.js` 与 `original-shell-runtime.js`，提供 document/window 等基础环境和微信前后台可见性桥接。
- 原版 14,477,903 字符 module script 未执行；`game.js` 仍为诊断入口。Node.js shell/lifecycle/MutationObserver smoke test 和 8 个模块语法检查通过。
- CloudBase、原版完整业务脚本、图片资源加载、微信真机验收仍未完成；仍是非发布原型。


## 第二十二轮：原版资源加载链路
- 核对原版 HTML 标题为《三国 · 仁义天下 V12.8.0》；资源清单 518 个逻辑键（491 SVG、16 WebP、7 JPEG、4 WAV），原始文件 SHA-256 全部匹配。
- 新增 `src/asset-manifest.js`、`src/asset-loader.js`；SVG/WebP 映射到 PNG 兼容副本，JPEG/WAV 保留原格式。
- 16 张 WebP 特效帧转出 PNG 副本；静态 HTML 的 5 个唯一内嵌 SVG 图标转为 PNG，原始 HTML 和原始资源不覆盖。
- 新增 `original/static-shell.js`、`original/SG_V103_Play.asset-bridged.js`；后者只对原版 `asset()` 做一次路径桥接，不改游戏业务逻辑。
- Canvas DOM 现支持静态图片预加载和动态图片按需加载；修复 flex 反向布局尺寸索引，并在重绘前清屏。
- 全量 514 图片资源模拟加载测试、静态 shell 与动态图片按需加载测试通过。
- 重要：`game.js` 仍为诊断入口；原版业务模块尚未真正启动，Audio/CloudBase/微信真机验收未完成；当前包不可发布。


## 第二十二阶段：原版资源路径与音频桥接
- 对照原版 module script 补齐 30 个 boss-v116 内嵌护甲 SVG，转换 PNG 并更新 manifest。
- 原版资源 key 集合 472 + 16 + 30 = 518；514 图片、4 WAV 音频，全部 runtimePath 均存在。
- asset() helper 仅替换为 `window.__v128ResolveAsset()` 本地资源解析；与原版脚本逐字对比，除该 helper 外其余业务源码一致。
- 增加基于 InnerAudioContext 的 Audio 兼容层；静态壳层图片预加载和 Audio mock 测试通过。
- game.js 仍是诊断入口，原版完整业务 module script 尚未运行；CloudBase 与真机验收未完成，仍为非发布原型。


## 第二十三阶段：原版业务脚本启动、Canvas 合成与资源分包
- 新增 `src/mini-game-bootstrap.js`；`game.js` 改为调用原版 `startOriginalGame()`，移除诊断页入口。
- 生成 `original/SG_V103_Play.runtime.js` 启动包装模块；由 14,494,045 bytes 的 asset-bridged 源码精简为 1,036,223 bytes。保留原版业务逻辑和资源 key，只外置 base64 资源 payload，改由本地 manifest 路径加载。
- `game.json` 新增 `game-assets` 分包；`bootOriginalGame()` 先调用 `wx.loadSubpackage()`，成功后才预加载静态页面和原版游戏资源。
- JPEG/WAV 运行副本一并放入 `assets_png/` 分包；`src/asset-manifest.js` 的 518 个 runtimePath 全部指向分包内文件，501 个唯一 runtimePath 均存在。
- `project.config.json` 配置 `packOptions.ignore`，排除原始 HTML、未精简桥接脚本、原始 SVG/WebP 目录和开发文档。
- Canvas DOM 补充静态 Canvas context/尺寸、离屏 Canvas 创建、Canvas 绘制合成、Pointer/touch 点击映射、绝对定位/inset、CSS min/max/clamp、:root、简单 :has、变量继承和 radial-gradient。
- Node.js mock 微信环境测试：分包加载顺序正确；247 次图片加载请求、238 个唯一请求、缺失资源 0；4 个 WAV 音频上下文；主城/设置页点击通过；开始游戏进入“桃园结义”，HUD 显示，HP 100/100，摇杆触摸开始/移动/结束通过。
- 源文件大小估算：主包约 1.41 MB、game-assets 分包约 9.33 MB、合计约 10.75 MB。不是微信开发者工具最终上传报告。
- CloudBase 云函数/数据库/云存档、管理员广告配置、邮件系统尚未接入；微信开发者工具、真机、审核和发布验收尚未完成。当前仍为开发验证版。
