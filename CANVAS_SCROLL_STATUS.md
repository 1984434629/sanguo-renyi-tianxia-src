# V12.8.0 Canvas DOM 滚动、裁剪与指针捕获扩展

## 原版源码依据
对原版模块扫描：
- `setPointerCapture()`：1 处
- `clientWidth/clientHeight/scrollHeight/scrollWidth`：3 处
- `scrollTop` / `scrollTo()`：0 处
因此本轮实现的是兼容能力补齐，不代表原版页面当前依赖滚动容器。

## 本轮新增
- 基础 `scrollTop` / `scrollLeft` 与内容尺寸统计
- overflow auto/scroll/hidden 的 Canvas 裁剪
- 触摸命中映射支持 Pointer Capture
- 可交互节点根据真实事件监听器动态参与命中测试

## 验证
Node.js smoke test 通过：
- 两个 60px 列表项的内容高度计算为 120px
- overflow 裁剪调用
- scrollTop 位移绘制
- pointerdown 后 setPointerCapture，在触点移出节点后仍保持指针捕获

## 限制
- 滚动目前只支持基本垂直/水平偏移，未实现惯性、滚动条、滚动链、嵌套滚动优先级。
- overflow 裁剪依赖 Canvas 2D save/clip/restore。
- 当前 Canvas DOM 仍不是完整浏览器 DOM/CSS。
- 原版完整业务模块尚未接入小游戏入口；游戏仍未完成端到端运行和微信真机验收。
