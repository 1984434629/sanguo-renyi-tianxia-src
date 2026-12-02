import { bootTapTapGame } from "./src/tap-bootstrap.js";

bootTapTapGame().catch(error => {
  console.error("[三国：仁义天下 V12.8.0 / TapTap] 启动失败", error);
});
