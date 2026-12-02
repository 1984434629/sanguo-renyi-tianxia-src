# V12.8.0 动画变换与帧循环扩展（本轮）

## 本轮新增
1. `src/css-motion.js`
   - 为相同函数序列的 transform 关键帧增加逐参数插值
   - 支持 translate/translateX/translateY、rotate/rotateZ、scale 等同名函数的数字参数插值
   - 单位一致时插值；单位或函数序列不兼容时在结束点切换，避免生成错误矩阵
2. `src/motion-clock.js`
   - 新增平台无关的逐帧时钟，使用 `platform.raf/caf`
   - 输出 timestamp、deltaSeconds、elapsedSeconds、frame
   - 微信小游戏 onHide 时停止帧循环，onShow 时恢复并重置 delta，避免后台恢复后出现超大帧间隔
3. `game.js`
   - 将诊断入口改为使用 motion clock
   - 仍保留诊断画面，并明确标注不是原版游戏；没有伪称已完成业务移植

## 验证
- transform keyframe：translateX(0) rotate(0) -> translateX(100px) rotate(90deg)，500ms 得到 translateX(50px) rotate(45deg)，Canvas 2D 收到 45° 旋转调用。
- 生命周期时钟：启动、onHide 停止、onShow 恢复、恢复首帧 delta 重置均通过 Node.js smoke test。
- game.js、canvas-dom.js、css-motion.js、motion-clock.js 语法检查结果见本轮构建记录；核心模块均应为 0 错误。

## 未完成 / 不能发布
- 原版 `SG_V103_Play.html` 的完整业务主模块仍未接入 `game.js`；当前入口仍显示诊断页。
- 动画 transform 的命中测试区域尚未应用逆矩阵；CSS 多动画合并、cubic-bezier/steps、var()、3D 透视仍不完整。
- 未在微信开发者工具和真机验证；不可提交审核或发布。
