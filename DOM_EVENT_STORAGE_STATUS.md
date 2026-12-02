# V12.8.0 DOM 事件与 localStorage 兼容扩展（本轮）

## 原版源码依据
原版主模块使用 localStorage 读取/写入 `rytx-v4`、`rytx-v3`、`rytx-v2`、`rytx-v1`、`rytx-token-v2`、`rytx-home-v5` 等存档与配置键。原版事件监听包括 pointerdown/move/up/cancel、click、keydown/keyup、blur、visibilitychange、scroll 和 dialog close；其中存在 `{ once:true }` 与 AbortSignal `{ signal }` 监听选项。

## 本轮新增
- 新增 `src/local-storage.js`：Web Storage 兼容的 getItem/setItem/removeItem/clear/key/length。
- 适配微信 `getStorageSync/setStorageSync/removeStorageSync/clearStorageSync/getStorageInfoSync`。
- 保持原版存档 key 原样，不改名、不重置、不重写存档结构。
- `src/wx-platform.js` 暴露 `storage` 与 `localStorage` 两个入口。
- DOM 事件增加 capture/target/bubble 阶段、stopImmediatePropagation、once、passive、AbortSignal、removeEventListener capture 匹配。
- `on<event>` 属性处理器纳入事件派发；修正 touch dispatch 避免属性处理器重复触发。

## 验证
Node.js smoke test 通过：
- capture -> target -> bubble 顺序
- once 监听仅触发一次
- AbortSignal abort 后监听不再触发
- localStorage 字符串化、key/length、removeItem、clear
- touch 事件触发 onpointerdown 恰好一次
- css-cascade/css-motion/canvas-dom/motion-clock/wx-platform/local-storage 六个模块语法检查通过

## 未完成 / 风险
- 原版 `localStorage` 调用尚未通过完整的 global shim 注入到原始 module script；本轮提供微信存储适配 API，但不代表原版存档已在小游戏运行中自动读写。
- 原版脚本还依赖完整 document/window/location、HTMLDialogElement、AudioContext、fetch/云端 API、真实 Canvas 与 CSS 等能力，仍需逐项移植。
- 当前 game.js 仍为迁移诊断入口，原版完整业务模块未接入。
- 未在微信开发者工具或真机验收；仍为开发原型，不可提交审核/发布。
