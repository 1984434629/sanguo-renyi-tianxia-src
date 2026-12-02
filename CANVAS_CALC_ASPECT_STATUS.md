# V12.8.0 Canvas DOM calc() 与 aspect-ratio 适配

## 原版源码依据
原版 CSS 扫描结果：
- `calc(...)`：19 处
- `aspect-ratio`：15 处
- `transform`：86 处（留待下一轮单独处理）

## 本轮新增
- `calc()` 基础算术解析：加、减、乘、除和括号
- 长度单位：px、百分比、vw、vh、dvh、rem、em
- `aspect-ratio` 比例计算：例如 9/16、720/1660、1、0.70
- 已将 Canvas DOM 当前视口尺寸用于 vw/vh/dvh 换算

## 验证
Node.js smoke test 通过：
- 360×800 视口下 `calc(100vw - 40px)` = 320px
- `calc(100dvh - 100px)` = 700px
- 180px 宽、9/16 比例得到 320px 高
- 80px 宽、1:1 比例得到 80px 高

## 限制
- `var()` 自定义属性、复杂 CSS 函数、min()/max()/clamp() 尚未支持。
- calc() 当前用于长度数值，不覆盖完整 CSS 类型检查与变量替换。
- aspect-ratio 只在一边尺寸明确、另一边缺省时推导；复杂 min/max 约束未实现。
- transform/动画仍未实现。
- 原版完整 HTML 业务模块仍未接入小游戏入口；无微信开发者工具与真机验收。
- 当前仍是开发原型，不能作为发布包。
