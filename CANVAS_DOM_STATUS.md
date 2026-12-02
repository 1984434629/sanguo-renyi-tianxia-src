# V12.8.0 Canvas DOM 兼容层状态（第二轮）

## 本轮针对原版源码新增
原版源码实际使用：
- `style.cssText` 1 处
- `style.setProperty()` 24 处
- `dataset.*` 72 处
- `getBoundingClientRect()` 9 处
- `closest()`、`isConnected`、动态 canvas `getContext()` 等接口
- pointer 事件及 `onpointer*` 属性

本轮扩展 `src/canvas-dom.js`：
- `style.cssText` 读写和 `setProperty/getPropertyValue`
- `closest()`、`isConnected`、`offsetWidth/offsetHeight`
- 动态 canvas 节点通过注入的 `createCanvas` 工厂取得 Canvas 2D context
- 触摸命中映射为 pointer 事件，并触发 `onpointer*` 属性回调
- 保留前轮节点树、属性、简单选择器、基础布局与绘制能力

## 本地验证
Node.js smoke test 通过：
- CSS text 写入
- id/class 查询
- closest / isConnected
- 动态 canvas getContext
- 触摸坐标命中并触发 pointerup
- Canvas 绘制调用

## 尚未完成 / 发布阻塞
- 未实现浏览器完整 CSS cascade、flex/grid/overflow/滚动、变换、伪元素、字体测量与完整 HTML parser。
- 复杂的 `getBoundingClientRect()` 仍依赖不完整布局模型。
- 原版主模块仍未整体接入此 DOM 层，小游戏入口仍是诊断页。
- 原版 UI、战斗循环、骨骼渲染、音频调用尚未完成端到端接线。
- 没有微信开发者工具或真机运行验收。

因此本工程是 Canvas DOM 兼容层原型，不是完整小游戏，不可提交发布。
