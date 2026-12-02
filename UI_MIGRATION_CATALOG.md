# V12.8.0 原版 UI 迁移目录（第二轮）

## 原版静态 DOM 节点
扫描得到 32 个静态 ID。迁移时应按原有节点职责映射，不改名、不改变交互语义。

| 节点 ID | 用途/状态 |
|---|---|
| `app` | 原版静态节点 |
| `game` | 原版静态节点 |
| `field` | 原版静态节点 |
| `hud` | 原版静态节点 |
| `battleHealth` | 原版静态节点 |
| `hpBar` | 原版静态节点 |
| `hpText` | 原版静态节点 |
| `xpBar` | 原版静态节点 |
| `levelText` | 原版静态节点 |
| `bossHud` | 原版静态节点 |
| `bossHpText` | 原版静态节点 |
| `bossPhase` | 原版静态节点 |
| `stick` | 原版静态节点 |
| `sword` | 原版静态节点 |
| `pause` | 原版静态节点 |
| `mute` | 原版静态节点 |
| `overlay` | 原版静态节点 |
| `panel` | 原版静态节点 |
| `loadingText` | 原版静态节点 |
| `loadingFill` | 原版静态节点 |
| `battleCoin` | 原版静态节点 |
| `battleGem` | 原版静态节点 |
| `chestReveal` | 原版静态节点 |
| `clock` | 原版静态节点 |
| `comboStatus` | 原版静态节点 |
| `heal` | 原版静态节点 |
| `hpValue` | 原版静态节点 |
| `kills` | 原版静态节点 |
| `levelUpToast` | 原版静态节点 |
| `loadingRetry` | 原版静态节点 |
| `notice` | 原版静态节点 |
| `stageName` | 原版静态节点 |

## 动态 UI 构造点
扫描原始主模块中的 36 处 `document.createElement()`，下面记录其所在函数、元素类型和可识别的 CSS class。动态界面不能只做一张背景图；按钮、弹窗、卡片、滚动区必须保留可交互行为。

| 原版函数 | 元素 | CSS class |
|---|---|---|
| `canvasOf` | `canvas` | `运行时赋值/组合` |
| `dailyPage` | `section` | `v45-lock-panel` |
| `dailyPage` | `section` | `v33-daily` |
| `render` | `button` | `运行时赋值/组合` |
| `drawShop` | `section` | `v44-draw` |
| `openCardFocus` | `dialog` | `v54-focus` |
| `spark` | `i` | `holo-spark` |
| `shopDaily` | `section` | `v32-shop-rewards` |
| `shopDaily` | `p` | `v31-claimed` |
| `renderTechHome` | `i` | `v33-dot` |
| `supportPanel` | `section` | `prep-support` |
| `supportPanel` | `div` | `prep-detail` |
| `v70Reveal` | `div` | `v70-reveal q` |
| `detail` | `div` | `prep-detail v70-detail` |
| `detail` | `div` | `prep-detail` |
| `showPanel` | `div` | `v71-result-emblem ` |
| `showPanel` | `h2` | `skill-emblem` |
| `showPanel` | `p` | `skill-emblem` |
| `showPanel` | `button` | `skill-emblem` |
| `showPanel` | `b` | `skill-emblem` |
| `showPanel` | `span` | `skill-emblem` |
| `showPanel` | `small` | `panel` |
| `requestSkillAd` | `section` | `reward-ad-layer` |
| `renderV93BossReport` | `section` | `v93-boss-report` |
| `renderV93BossReport` | `h3` | `v93-boss-grid` |
| `renderV93BossReport` | `div` | `v93-boss-grid` |
| `renderV93BossReport` | `article` | `v93-boss-card` |
| `renderV93BossReport` | `b` | `v93-boss-loot` |
| `renderV93BossReport` | `small` | `v93-boss-loot` |
| `renderV93BossReport` | `p` | `v93-boss-loot` |
| `renderV93BossReport` | `small` | `v93-boss-loot` |
| `renderV93BossReport` | `small` | `v93-boss-loot` |
| `renderV93BossReport` | `small` | `v93-boss-loot` |
| `end` | `div` | `v28-result v124-result` |
| `end` | `button` | `primary v31-ad-button` |
| `end` | `p` | `v31-claimed` |

## CSS 资源
- 原版内嵌 CSS：233,670 字符。
- CSS class selector 命中：3254 次，417 个不同 class。
- 动态 className 中识别到 36 个不同 class。
- 必须保留原 CSS 中的尺寸、间距、颜色、层级、字体和动画定义；Canvas 映射需逐组件对照截图。

## 本轮迁移优先级
1. 主游戏根节点：`#app`、`#game`、`#field`。
2. 战斗 HUD：`#hud`、`#battleHealth`、`#hpBar`、`#hpText`、`#xpBar`、`#levelText`、`#bossHud`。
3. 战斗控制：`#stick`、`#sword`、`#pause`、`#mute`。
4. 通用弹窗：`#overlay`、`#panel`。
5. 主城动态面板：`renderTechHome`、`showPanel`、`dailyPage`、`shopDaily`、`supportPanel`。
6. 结算与首领报告：`end`、`renderV93BossReport`。

## 重要边界
本目录只是原版 UI 结构清点和移植顺序，不是已完成 UI 兼容层。下一阶段要实现 Canvas UI 节点树、布局、绘制、滚动和触摸命中，再逐个接入原版业务回调。
