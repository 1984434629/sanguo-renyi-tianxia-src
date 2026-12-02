# V12.8.0 Canvas CSS 渐变背景绘制扩展

## 本轮新增
- Canvas DOM 绘制器支持 CSS `linear-gradient(...)` 背景的基础解析
- 支持角度（deg）与常见 `to right/left/top/bottom` 方向
- 支持多段颜色 stop 和百分比 stop
- 渐变背景可与圆角裁剪组合绘制

## 原版依据
原版 CSS 多处使用渐变背景，例如战斗 HUD、生命条、顶部信息栏和弹窗面板。本轮优先补齐这一类直接影响原版视觉的样式。

## 验证
Node.js smoke test 通过：
- `linear-gradient(110deg, ...)` 解析
- Canvas createLinearGradient 调用
- 两个颜色 stop 写入
- 渐变矩形绘制

## 限制
- 尚不支持 radial/conic gradients、重复渐变、复杂颜色函数和完整 CSS 背景图层。
- 当前简化布局器仍无法完整还原原版 CSS 的 calc、viewport units、grid、aspect-ratio、复杂媒体查询等。
- 原版 HTML 主模块尚未接入小游戏入口，主城/战斗仍未端到端运行。
- 未进行微信开发者工具和真机验收；此包仍为开发原型，不可提交发布。
