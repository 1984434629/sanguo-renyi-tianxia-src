# V12.8.0 Canvas DOM 布局与绘制扩展（本轮）

## 本轮新增
- Flex row/column 基础布局
- `justify-content`: flex-start/center/flex-end/space-between/space-around/space-evenly
- `align-items` / `align-self`: stretch/center/flex-start/flex-end
- `gap`、padding 四边、margin 四边、width/height 百分比基础处理
- 文字 font-size/font-family/font-weight/line-height/text-align
- opacity
- border-radius（依赖 Canvas roundRect）
- 图片 object-fit: contain/cover 的基础绘制与裁切

## 验证
Node.js smoke test 通过：
- 横向 Flex 子项顺序、尺寸、间距
- align-items:center
- 背景/圆角绘制路径调用
- 文字绘制
- 触摸命中与 pointerup 事件

## 仍然不支持/不代表完整还原
- flex-wrap、flex-grow/shrink、复杂嵌套测量、自动内容高度与真实字体排版
- CSS transform/transition/keyframes、媒体查询、伪类、阴影和渐变完整语义
- overflow/滚动裁剪、固定定位、复杂层叠上下文
- 图片加载异步与资源路径仍需接入 loader
- 原版 HTML 完整业务模块仍未接入小游戏入口；主城、战斗与流程尚未端到端运行
- 目前无微信开发者工具编译和真机验证

本轮是 Canvas 布局/绘制能力的原型扩展，不是可发布游戏。
