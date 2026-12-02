# 微信小游戏资源分包状态

## 配置
`game.json`：
```json
{
  "subPackages": [
    { "name": "game-assets", "root": "assets_png/" }
  ]
}
```

`src/mini-game-bootstrap.js` 在创建资源加载器和预加载静态图片之前，等待：
```js
wx.loadSubpackage({ name: "game-assets", success, fail });
```

## 内容
- 目录：`assets_png/`
- 文件数：506
- 总字节：9,781,867（约 9.33 MB）
- 包含 PNG 角色/UI/特效资源，以及复制到分包内的 7 张 JPEG、4 个 WAV。
- 资源 manifest：518 个逻辑键、501 个唯一 runtimePath，全部指向现有文件。
- 原始 SVG/WebP/JPEG/WAV 仍保存在 `assets/`，作为源文件备份；通过 `project.config.json` 的 `packOptions.ignore` 排除上传。

## 上传体积估算
- 主包：约 1.41 MB。
- 资源分包：约 9.33 MB。
- 合计：约 10.75 MB。
- 此处按当前源文件字节数估算，不代表微信开发者工具最终压缩/编译结果。

## 验证
Node.js mock `wx.loadSubpackage` 测试确认先加载 `game-assets`，后加载图片和原版业务模块；图片资源缺失 0。
真实微信开发者工具和手机端仍需验证分包加载、路径访问和首次启动耗时。
