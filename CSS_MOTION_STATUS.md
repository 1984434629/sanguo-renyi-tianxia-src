# V12.8.0 CSS Motion 动画兼容层（本轮）

## 原版源码依据
从 `original/SG_V103_Play.html` 提取的内嵌 CSS（233,670 字符）中识别到 32 组 `@keyframes`。原版还包含 animation 与 transition 声明，因此本轮优先实现可由 Canvas 逐帧采样的基础动画能力。

## 本轮新增
- 新增 `src/css-motion.js`，不依赖浏览器 DOM、定时器或全局 window。
- 解析普通 `@keyframes` / `@-webkit-keyframes`。
- 支持 from、to、百分比关键帧与多属性插值。
- 支持 animation shorthand 的 name、duration、delay、timing、iteration、direction、fill 基础字段。
- 支持 linear/ease/ease-in/ease-out/ease-in-out 基础缓动。
- 支持数字同单位插值及 #RGB/#RRGGBB 颜色插值。
- 支持 transition 对数值同单位属性进行基础过渡。
- Canvas DOM 已集成 motion sampler：`render(timestamp)`、`advanceMotion(timestamp)`，`getComputedStyle(node)` 返回该时刻采样后的样式。
- `addStyleSheet()` 会重建 CSS cascade 与 motion engine。

## 验证
- Node.js smoke test：2 秒 pulse 动画在 1 秒处 width=60px、opacity=0.5。
- transition 从 20px 到 120px，500ms 采样得到 70px。
- infinite 动画循环采样测试通过。
- 原版 CSS 解析出 32 组 keyframes。
- `canvas-dom.js`、`css-motion.js`、`css-cascade.js` 语法检查通过。

## 限制
- transform 属性关键帧的插值尚未实现；当前 transform 绘制层仍仅支持前一轮的静态变换解析。
- 不支持复杂 CSS easing cubic-bezier/steps、动画暂停/播放状态、多个 animation 并行组合、CSS variables、filter/shadow 等属性。
- CSS transition 目前覆盖数值同单位和十六进制颜色，不能替代浏览器完整 transition 语义。
- Canvas DOM 动画需要宿主每帧传入时间戳（`advanceMotion(timestamp)`）；尚未接入原版完整业务主循环。
- `game.js` 仍是迁移诊断页，原版完整 HTML 业务模块、主城、战斗和微信真机流程尚未端到端接入。
- 本工程仍为开发原型，不可提交审核或发布。
