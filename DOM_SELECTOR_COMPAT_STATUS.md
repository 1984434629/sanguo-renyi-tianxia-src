# V12.8.0 DOM 选择器兼容性扩展（本轮）

## 原版源码依据
从原版 `SG_V103_Play.html` 的唯一 module script 中扫描到 182 处可静态识别的 `querySelector()` / `querySelectorAll()` 字符串调用。选择器以大量 `[data-*]` 属性和类名为主；也出现 `.card:not(.flipped)`、`.v54-focus[open]` 以及后代/子元素组合查询。

## 本轮修改
- `src/css-cascade.js` 导出 `matchesSelector()`，DOM 查询与 CSS 级联共用同一套选择器匹配。
- `MiniNode.querySelectorAll()` 由原先仅匹配单个 tag/id/class/attribute，升级为支持逗号组、后代组合器、直接子元素组合器。
- 增加基础状态伪类：`:not(simple-selector)`、`:open`、`:closed`、`:checked`、`:disabled`、`:enabled`、`:first-child`、`:last-child`。
- 增加 `hasAttribute()`，支持 open/checked/disabled 等属性状态判断。
- 属性选择器支持存在判断和精确等值判断；动态构造的 `[data-item="..."]` 形式可按实际值匹配。

## 验证
Node.js smoke test 通过：
- `.parent > .child`
- `.parent .deep`
- `.card:not(.flipped)`
- `.focus[open]`
- CSS computed style 与 DOM query 结果一致

## 未完成 / 风险
- 不支持兄弟组合器 `+` / `~`、`:nth-child()`、`:has()`、复杂嵌套 `:not()`、属性前缀/包含匹配等完整 CSS 选择器规范。
- 伪类只实现少量原版可见用法；未模拟浏览器所有交互状态。
- 原版业务 module script 尚未接入微信小游戏入口；该轮仅增强 DOM 兼容层，不代表主城/战斗可运行。
- 未在微信开发者工具与真机验证；仍是开发原型，不可发布。
