# V12.8.0 浏览器 API 兼容状态

本表基于原版 `<script type="module">` 统计，不是估算。

| 原版 API | 原版调用数 |
|---|---:|
| `document.createElement` | 36 |
| `document.getElementById` | 1 |
| `document.querySelector` | 5 |
| `document.querySelectorAll` | 3 |
| `innerHTML writes` | 36 |
| `textContent writes` | 66 |
| `style mutations` | 46 |
| `classList mutations` | 38 |
| `event listener registration` | 16 |
| `localStorage operations` | 24 |
| `new Image` | 1 |
| `new Audio` | 1 |
| `matchMedia` | 8 |

## 本轮新增
- `src/browser-compat.js`：为小游戏环境补充 `Image`、`Audio`、`localStorage`、`requestAnimationFrame`、`matchMedia` 等接口的桥接基础。
- 这些接口只有在原生环境缺失时才安装，避免覆盖已有实现。

## 仍未完成的核心阻塞
- `document.createElement` 创建的动态 UI 节点需要映射成 Canvas UI 节点树。
- `innerHTML` 模板、CSS class/style、按钮事件、滚动列表和布局需要保留原始交互语义。
- 原版游戏入口仍未整体接入该兼容层；当前小游戏入口仍为诊断程序。
- 音频资源路径和原版音频对象的所有事件行为尚需真机回归。

因此本轮是兼容桥接模块，不是完整游戏移植或可发布包。
