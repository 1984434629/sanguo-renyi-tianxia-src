# V12.8.0 Canvas DOM Grid 布局扩展

## 原版源码依据
从原版内嵌 CSS 统计：
- `display:grid`：156 处
- `grid-template-columns`：100 处
- `grid-template-rows`：7 处
- `grid-column`：18 处
- `grid-row`：9 处

因此 Grid 是原版界面还原的高优先级兼容点。

## 本轮新增
- `display:grid` / `inline-grid` 基础网格布局
- `grid-template-columns` / `grid-template-rows`
- `repeat(N, track)` 展开
- px、百分比与 fr 基础轨道尺寸
- `minmax(min,max)` 的基础最小轨道读取
- `gap`、`row-gap`、`column-gap`
- 基础 `grid-column` / `grid-row` 行列指定与 span
- `align-items` / `justify-items` / `align-self` / `justify-self` 的基础对齐

## 验证
Node.js smoke test 通过：3 列 × 2 行网格，90px 列宽、10px 间距、两行位置正确。

## 限制
- 未实现完整 CSS Grid 自动放置算法、命名线、区域模板、隐式轨道、auto-fit/auto-fill 与复杂 minmax。
- `fr` 按当前容器可用宽度简单分配。
- 网格内容高度、跨行尺寸与动态测量仍为简化模型。
- `calc()`、aspect-ratio、viewport units、transform 与媒体查询尚未完整支持。
- 原版完整业务模块仍未接入小游戏入口；未进行微信开发者工具/真机验收。
- 当前工程仍为开发原型，不可发布。
