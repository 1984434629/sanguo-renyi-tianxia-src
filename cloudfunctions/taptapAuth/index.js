const cloud = require("wx-server-sdk");
const crypto = require("crypto");
const https = require("https");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

function getJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, response => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", chunk => body += chunk);
      response.on("end", () => {
        try {
          const data = JSON.parse(body || "{}");
          if (response.statusCode < 200 || response.statusCode >= 300) {
            reject(new Error(`TapTap code2Session HTTP ${response.statusCode}`));
          } else resolve(data);
        } catch (error) { reject(error); }
      });
    }).on("error", reject);
  });
}

exports.main = async (event) => {
  let body = event?.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (_) { body = {}; }
  }
  const code = event?.code || body?.code;
  const appid = process.env.TAPTAP_MINIAPP_ID;
  const secret = process.env.TAPTAP_MINIAPP_SECRET;
  if (!code) return { statusCode: 400, body: JSON.stringify({ error: "missing_code" }) };
  if (!appid || !secret) {
    return { statusCode: 500, body: JSON.stringify({ error: "TapTap server credentials are not configured" }) };
  }

  const url = new URL("https://cloud-miniapp.tapapis.cn/auth/v1/jscode2session");
  url.searchParams.set("appid", appid);
  url.searchParams.set("secret", secret);
  url.searchParams.set("js_code", code);
  url.searchParams.set("grant_type", "authorization_code");

  const payload = await getJson(url);
  if (payload.errcode || !payload.openid || !payload.session_key) {
    return { statusCode: 401, body: JSON.stringify({ error: "taptap_login_exchange_failed" }) };
  }

  const token = crypto.randomBytes(32).toString("hex");
  const db = cloud.database();
  const now = new Date();
  await db.collection("taptap_sessions").add({
    data: {
      token, openid: payload.openid, unionid: payload.unionid || "",
      sessionKey: payload.session_key, createdAt: now,
      expiresAt: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
    }
  });

  // Never return session_key to the client.
  return { statusCode: 200, body: JSON.stringify({ token, userId: payload.openid }) };
};
