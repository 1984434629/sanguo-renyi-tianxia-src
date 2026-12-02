# V12.8.0 CSS 级联引擎原型

## 源码依据
原版 HTML 内嵌 CSS 约 233,670 字符；本轮为其建立样式解析与选择器匹配基础。

## 新增 `src/css-cascade.js`
- CSS 注释清理
- 普通 selector/declaration 解析
- 逗号分组选择器
- 标签、ID、class、属性选择器
- 后代与直接子代组合器
- 简单 specificity 与 source order
- `!important` 和 inline style 优先级

## 本地测试
已通过 Node.js smoke test：验证 `button`、`.panel > button.primary`、`#panel[data-page="heroes"] button`、级联优先级与 inline style 覆盖。

## 不支持范围
- @media/@supports 等条件规则未执行
- :hover/:active/:disabled/:has 等伪类未完整实现
- ::before/::after 不会生成伪元素
- CSS variables、calc、transform、animation、grid/flex 真实排版尚未实现
- 当前 CSS 引擎尚未接入 Canvas DOM 的 layout/render pipeline
- 未将原版完整主模块接入小游戏入口

因此本轮仍是独立样式解析原型，不是完整 DOM/CSS 兼容层或可发布游戏。
