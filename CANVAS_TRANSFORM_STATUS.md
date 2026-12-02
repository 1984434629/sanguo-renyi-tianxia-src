# V12.8.0 Canvas DOM Transform 适配

## 原版源码依据
原版 CSS 扫描：
- transform：86 处（61 种不同写法）
- transform-origin：4 种写法

常见原版用法包括 translate/translateX/translateY、rotate/rotateY、scale，以及 transform-origin。

## 本轮新增
- Canvas 2D transform 绘制矩阵
- translate / translateX / translateY
- rotate / rotateZ
- scale / scaleX / scaleY
- transform-origin（常见 left/top/right/bottom/center 与百分比）
- rotateX / rotateY 的二维投影近似（按 cos 缩放，不是真正 3D）
- 变换作用于节点及其子节点绘制

## 验证
Node.js smoke test 通过：
- translateX(50%) 位移
- rotate(90deg)
- scale(1.2)
- rotateY(180deg) 水平翻转近似
- Canvas save/restore 配对

## 限制
- transform 中包含 var() 或 calc() 时跳过，需先实现 CSS 变量计算。
- rotateX/rotateY 仅为 2D cos 缩放近似，不支持透视、3D 矩阵与 backface-visibility。
- 变换后的触摸命中区域仍按未变换矩形计算。
- transition/animation 时间轴与关键帧尚未实现。
- 原版完整 HTML 业务模块仍未接入小游戏入口；未完成微信工具/真机验收。
- 当前仍是开发原型，不可发布。
